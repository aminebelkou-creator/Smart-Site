import configPromise from "@payload-config"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import { buildLateEmail, getTeacher, schoolNow } from "@/lib/late"

export const dynamic = "force-dynamic"

const clean = (value: unknown, max = 200) =>
  typeof value === "string" ? value.trim().slice(0, max) : ""

export async function POST(request: Request) {
  const teacher = await getTeacher()
  if (!teacher) {
    return NextResponse.json({ ok: false, error: "Please sign in again." }, { status: 401 })
  }

  let body: Record<string, unknown> = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 })
  }

  const studentName = clean(body.studentName)
  const parentEmail = clean(body.parentEmail).toLowerCase()
  const parentName = clean(body.parentName)
  const grade = clean(body.grade, 40)
  const reason = clean(body.reason)
  let arrivalTime = clean(body.arrivalTime, 5)

  if (!studentName) {
    return NextResponse.json({ ok: false, error: "Please enter the student's name." }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail)) {
    return NextResponse.json({ ok: false, error: "Please enter a valid parent email." }, { status: 400 })
  }

  const now = schoolNow()
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(arrivalTime)) arrivalTime = now.time

  const payload: any = await getPayload({ config: configPromise })
  const studentKey = `${studentName.toLowerCase().replace(/\s+/g, " ")}|${parentEmail}`

  const existing = await payload.count({
    collection: "late-arrivals",
    where: {
      and: [{ studentKey: { equals: studentKey } }, { monthKey: { equals: now.monthKey } }],
    },
    overrideAccess: true,
  })
  const monthCount = (existing.totalDocs || 0) + 1

  const doc = await payload.create({
    collection: "late-arrivals",
    data: {
      studentName,
      grade,
      parentName,
      parentEmail,
      dateKey: now.dateKey,
      monthKey: now.monthKey,
      arrivalTime,
      reason,
      recordedBy: teacher.name || teacher.email,
      studentKey,
      monthCount,
      emailStatus: "pending",
    },
    overrideAccess: true,
  })

  const message = buildLateEmail({
    studentName,
    parentName,
    dateKey: now.dateKey,
    arrivalTime,
    reason,
    monthCount,
    monthKey: now.monthKey,
  })

  let emailStatus: "sent" | "failed" = "sent"
  let emailError = ""
  try {
    await payload.sendEmail({ to: parentEmail, ...message })
  } catch (error) {
    emailStatus = "failed"
    emailError = error instanceof Error ? error.message.slice(0, 200) : "Email could not be sent"
  }

  await payload.update({
    collection: "late-arrivals",
    id: doc.id,
    data: { emailStatus, emailError },
    overrideAccess: true,
  })

  return NextResponse.json({
    ok: true,
    monthCount,
    emailStatus,
    emailError,
    message:
      emailStatus === "sent"
        ? `${studentName} marked late (${monthCount} this month). Email sent to ${parentEmail}.`
        : `${studentName} marked late (${monthCount} this month), but the email could not be sent. It is saved in the list.`,
  })
}
