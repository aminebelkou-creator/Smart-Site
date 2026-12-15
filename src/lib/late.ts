import { cookies } from "next/headers"
import configPromise from "@payload-config"
import { getPayload } from "payload"

import { TEACHER_COOKIE, readSessionToken } from "@/lib/teacher-auth"

export const SCHOOL_TZ = "Africa/Casablanca"

export const LATE_REASONS = [
  "Transport",
  "Illness",
  "Appointment",
  "Family reason",
  "Overslept",
  "No reason given",
  "Other",
]

/** Current date/time parts in the school's time zone. */
export function schoolNow(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: SCHOOL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const get = (type: string) => parts.find(p => p.type === type)?.value || ""
  const year = get("year")
  const month = get("month")
  const day = get("day")
  return {
    dateKey: `${year}-${month}-${day}`,
    monthKey: `${year}-${month}`,
    time: `${get("hour")}:${get("minute")}`,
  }
}

export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-").map(Number)
  if (!y || !m) return monthKey
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
}

export function ordinal(n: number): string {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1:
      return `${n}st`
    case 2:
      return `${n}nd`
    case 3:
      return `${n}rd`
    default:
      return `${n}th`
  }
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

export function isMonthKey(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

/** The signed-in teacher (from the teacher cookie), or null. */
export async function getTeacher() {
  const id = readSessionToken((await cookies()).get(TEACHER_COOKIE)?.value)
  if (!id) return null
  const payload: any = await getPayload({ config: configPromise })
  try {
    const teacher = await payload.findByID({
      collection: "teacher-access",
      id,
      depth: 0,
      overrideAccess: true,
    })
    if (!teacher || teacher.active === false) return null
    return teacher
  } catch {
    return null
  }
}

export function buildLateEmail(input: {
  studentName: string
  parentName?: string
  dateKey: string
  arrivalTime: string
  reason?: string
  monthCount: number
  monthKey: string
}) {
  const { studentName, parentName, arrivalTime, reason, monthCount, monthKey } = input
  const greeting = parentName ? `Dear ${parentName},` : "Dear Parent/Guardian,"
  const [y, m, d] = input.dateKey.split("-")
  const dateText = `${d}/${m}/${y}`
  const month = monthLabel(monthKey)
  const countLine =
    monthCount === 1
      ? `This is the first time ${studentName} has been late in ${month}.`
      : `This is the ${ordinal(monthCount)} time ${studentName} has been late in ${month} (${monthCount} late arrivals so far this month).`
  const reasonLine = reason ? `Reason given: ${reason}.` : ""

  const subject = `Late arrival: ${studentName}, ${dateText}`
  const lines = [
    greeting,
    "",
    `We are writing to let you know that ${studentName} arrived at school at ${arrivalTime} today, ${dateText}, after the start of the school day.`,
    reasonLine,
    countLine,
    "",
    "Arriving on time helps your child settle in and avoids missing the start of lessons. If there is anything we can do to help, please reply to this email.",
    "",
    "Kind regards,",
    "American Group International",
  ].filter((line, i, arr) => !(line === "" && arr[i - 1] === ""))

  const text = lines.join("\n")
  const html = lines
    .map(line => (line === "" ? "<br>" : `<p style="margin:0 0 8px">${escapeHtml(line)}</p>`))
    .join("")
  return { subject, text, html }
}
