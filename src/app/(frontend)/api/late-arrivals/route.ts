import configPromise from "@payload-config"
import { randomUUID } from "node:crypto"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import { getServerSideURL } from "@/lib/get-url"
import { lateKind } from "@/lib/late-kinds"
import { TEACHER_COOKIE, readSessionToken } from "@/lib/teacher-auth"

export const dynamic = "force-dynamic"

const SCHOOL_TZ = "Africa/Casablanca"
// The school keeps a copy of every notice, in the same inboxes as the other website forms.
const SCHOOL_COPY = ["americanschoolagadir@gmail.com", "groupinternationala@gmail.com"]
const REPLY_TO = "groupinternationala@gmail.com"

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

/** YYYY-MM for a date in school time. */
function monthKeyOf(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: SCHOOL_TZ, year: "numeric", month: "2-digit" }).formatToParts(date)
  const y = parts.find(p => p.type === "year")?.value
  const m = parts.find(p => p.type === "month")?.value
  return `${y}-${m}`
}

async function currentStaff(payload: any) {
  const id = readSessionToken((await cookies()).get(TEACHER_COOKIE)?.value)
  if (!id) return null
  try {
    const staff = await payload.findByID({ collection: "teacher-access", id, depth: 0, overrideAccess: true })
    return staff && staff.active !== false ? staff : null
  } catch {
    return null
  }
}

export async function POST(request: Request) {
  const payload: any = await getPayload({ config: configPromise })
  const staff = await currentStaff(payload)
  if (!staff) return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 })

  let body: Record<string, unknown> = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 })
  }
  const text = (key: string, max = 200) => (typeof body[key] === "string" ? (body[key] as string).trim().slice(0, max) : "")

  const studentName = text("studentName")
  const grade = text("grade", 40)
  const parentName = text("parentName")
  const parentEmail = text("parentEmail").toLowerCase()
  const reason = text("reason", 300)
  const kind = lateKind(text("kind", 40))
  const early = kind.value === "leaving-early"
  if (!studentName) return NextResponse.json({ ok: false, error: "Student name is required." }, { status: 400 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail) || /[,;<>"]/.test(parentEmail)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid parent email." }, { status: 400 })
  }

  let arrived = new Date()
  const given = text("arrivedAt", 40)
  if (given) {
    const d = new Date(given)
    if (!Number.isNaN(d.getTime())) arrived = d
  }
  // The tablet's own day and time, printed as typed so a time zone difference cannot change them.
  const localDay = /^\d{4}-\d{2}-\d{2}$/.test(text("localDay")) ? text("localDay") : ""
  const localTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(text("localTime")) ? text("localTime") : ""
  const minutes = Number(body.minutesLate)
  const minutesLate = Number.isInteger(minutes) && minutes >= 1 && minutes <= 300 ? minutes : null
  const monthKey = localDay ? localDay.slice(0, 7) : monthKeyOf(arrived)

  const previous = await payload.count({
    collection: "late-arrivals",
    where: {
      and: [
        { monthKey: { equals: monthKey } },
        { parentEmail: { equals: parentEmail } },
        { studentName: { equals: studentName } },
        early ? { kind: { equals: "leaving-early" } } : { kind: { not_equals: "leaving-early" } },
      ],
    },
    overrideAccess: true,
  })
  const monthCount = (previous.totalDocs || 0) + 1

  const confirmToken = randomUUID()

  const doc = await payload.create({
    collection: "late-arrivals",
    data: {
      studentName,
      grade,
      parentName,
      parentEmail,
      arrivedAt: arrived.toISOString(),
      reason,
      minutesLate,
      signedInBy: staff.name || staff.email,
      monthKey,
      monthCount,
      emailSent: false,
      kind: kind.value,
      confirmToken,
    },
    overrideAccess: true,
  })

  const schoolWhen = new Intl.DateTimeFormat("en-GB", {
    timeZone: SCHOOL_TZ,
    dateStyle: "full",
    timeStyle: "short",
  }).format(arrived)
  const when =
    localDay && localTime
      ? `${new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "full" }).format(new Date(`${localDay}T12:00:00Z`))} at ${localTime}`
      : schoolWhen
  const monthName = new Intl.DateTimeFormat("en-GB", { timeZone: SCHOOL_TZ, month: "long", year: "numeric" }).format(arrived)
  const times = monthCount === 1 ? "1 time" : `${monthCount} times`
  const greeting = parentName ? `Dear ${esc(parentName)},` : "Dear parent or guardian,"

  const confirmUrl = `${getServerSideURL()}/late-arrivals/confirm?token=${confirmToken}`

  let emailSent = false
  try {
    await payload.sendEmail({
      to: parentEmail,
      replyTo: REPLY_TO,
      subject: `${kind.label}: ${studentName}, ${new Intl.DateTimeFormat("en-GB", { timeZone: SCHOOL_TZ, dateStyle: "medium" }).format(arrived)}`,
      html: `<p>${greeting}</p>
<p>We are writing to let you know that <strong>${esc(studentName)}</strong>${grade ? ` (${esc(grade)})` : ""} ${kind.phrase} on ${esc(when)}.${minutesLate ? ` They were <strong>${minutesLate} ${minutesLate === 1 ? "minute" : "minutes"} late</strong>.` : ""}${reason ? ` The reason given was: ${esc(reason)}.` : ""}</p>
<p>This is the <strong>${times}</strong> that ${esc(studentName)} has ${early ? "left early" : "been late"} in ${esc(monthName)}.</p>
<p><strong>Please confirm that you received this message:</strong></p>
<p><a href="${confirmUrl}" style="display:inline-block;background:#0A3161;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none">I received this message</a></p>
<p>If you have a question, or did not expect this, please reply to this email.</p>
<p>Kind regards,<br>${esc(String(staff.name || "The school office"))}<br>American Group International</p>`,
    })
    emailSent = true
    await payload.update({ collection: "late-arrivals", id: doc.id, data: { emailSent: true }, overrideAccess: true })
  } catch (error) {
    payload.logger?.error?.(`Late arrival email failed: ${(error as Error)?.message}`)
  }

  // Sent separately, without the parent's confirm button, so staff cannot confirm by mistake.
  try {
    await payload.sendEmail({
      to: SCHOOL_COPY,
      replyTo: parentEmail,
      subject: `${emailSent ? "Copy" : "NOT SENT TO PARENT"}: ${kind.label}: ${studentName}`,
      html: `<p>${emailSent ? `This notice was emailed to the parent at ${esc(parentEmail)}.` : `<strong>The email to the parent (${esc(parentEmail)}) could not be sent.</strong> Please contact them.`}</p>
<p>Student: ${esc(studentName)}<br>Grade: ${esc(grade || "-")}<br>Type: ${esc(kind.label)}<br>When: ${esc(when)}${minutesLate ? `<br>Minutes late: ${minutesLate}` : ""}${reason ? `<br>Reason: ${esc(reason)}` : ""}<br>Total this month: ${monthCount}</p>`,
    })
  } catch (error) {
    payload.logger?.error?.(`Late arrival school copy failed: ${(error as Error)?.message}`)
  }

  return NextResponse.json({ ok: true, monthCount, emailSent })
}
