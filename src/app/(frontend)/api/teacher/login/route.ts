import configPromise from "@payload-config"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import {
  TEACHER_COOKIE,
  clearFailures,
  createSessionToken,
  isAgiEmail,
  isThrottled,
  normalizeEmail,
  recordFailure,
  sessionCookieOptions,
  verifyPasscode,
} from "@/lib/teacher-auth"

export const dynamic = "force-dynamic"

const FAIL = { ok: false, error: "That email or passcode is not correct." }

export async function POST(request: Request) {
  let body: { email?: unknown; passcode?: unknown } = {}
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(FAIL, { status: 400 })
  }

  const email = typeof body.email === "string" ? normalizeEmail(body.email) : ""
  const passcode = typeof body.passcode === "string" ? body.passcode.trim() : ""
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  const key = `${ip}|${email}`

  if (isThrottled(key) || isThrottled(`ip|${ip}`)) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please wait 15 minutes and try again." },
      { status: 429 },
    )
  }

  if (!isAgiEmail(email)) {
    recordFailure(`ip|${ip}`)
    return NextResponse.json(
      { ok: false, error: "Please use your AGI school email (it has "agi" before the @, like mr.noor.agi@gmail.com)." },
      { status: 401 },
    )
  }

  const payload: any = await getPayload({ config: configPromise })
  const found = await payload.find({
    collection: "teacher-access",
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const teacher = found.docs[0]

  const valid = Boolean(
    teacher && teacher.active !== false && passcode && verifyPasscode(passcode, teacher.passcodeHash),
  )

  if (!valid) {
    recordFailure(key)
    recordFailure(`ip|${ip}`)
    return NextResponse.json(FAIL, { status: 401 })
  }

  clearFailures(key)
  await payload.update({
    collection: "teacher-access",
    id: teacher.id,
    data: { lastLogin: new Date().toISOString() },
    overrideAccess: true,
  })

  const response = NextResponse.json({ ok: true })
  response.cookies.set(TEACHER_COOKIE, createSessionToken(String(teacher.id)), sessionCookieOptions)
  return response
}
