import crypto from "crypto"

/*************************************************************************/
/*  TEACHER AREA AUTH (email + personal passcode, signed cookie)
/*************************************************************************/

export const TEACHER_COOKIE = "agi_teacher"
const SESSION_SECONDS = 60 * 60 * 24 * 7

const OFFICIAL_DOMAIN = "americangroup-international.com"

/** Email must contain "agi" or belong to the official AGI domain. */
export function isAgiEmail(email: string): boolean {
  const value = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return false
  return value.includes("agi") || value.endsWith(`@${OFFICIAL_DOMAIN}`)
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

function secret(): string {
  const value = process.env.PAYLOAD_SECRET
  if (!value) throw new Error("PAYLOAD_SECRET is required")
  return value
}

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex")
  const hash = crypto.scryptSync(passcode, salt, 64).toString("hex")
  return `${salt}:${hash}`
}

export function verifyPasscode(passcode: string, stored: string | null | undefined): boolean {
  if (!stored || !stored.includes(":")) return false
  const [salt, hash] = stored.split(":")
  const expected = Buffer.from(hash, "hex")
  const actual = crypto.scryptSync(passcode, salt, expected.length)
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(payload).digest("hex")
}

export function createSessionToken(teacherId: string): string {
  const expires = Math.floor(Date.now() / 1000) + SESSION_SECONDS
  const payload = `${teacherId}.${expires}`
  return `${payload}.${sign(payload)}`
}

/** Returns the teacher id if the token is valid and not expired. */
export function readSessionToken(token: string | undefined): string | null {
  if (!token) return null
  const parts = token.split(".")
  if (parts.length !== 3) return null
  const [id, expires, signature] = parts
  const expected = sign(`${id}.${expires}`)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
  if (Number(expires) < Math.floor(Date.now() / 1000)) return null
  return id
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_SECONDS,
}

/** Simple in-memory throttle: 6 failed attempts per 15 minutes per key. */
const failures = new Map<string, { count: number; reset: number }>()
export function isThrottled(key: string): boolean {
  const entry = failures.get(key)
  if (!entry) return false
  if (entry.reset < Date.now()) {
    failures.delete(key)
    return false
  }
  return entry.count >= 6
}
export function recordFailure(key: string): void {
  const entry = failures.get(key)
  if (!entry || entry.reset < Date.now()) {
    failures.set(key, { count: 1, reset: Date.now() + 15 * 60 * 1000 })
  } else {
    entry.count += 1
  }
}
export function clearFailures(key: string): void {
  failures.delete(key)
}
