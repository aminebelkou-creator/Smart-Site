import { APIError, type CollectionBeforeValidateHook } from "payload"

/*************************************************************************/
/*  FORM SPAM GUARD (AGI)
/*  Runs on public form submissions only (not for signed-in users).
/*  1. Honeypot: a hidden field real visitors never fill (header x-agi-hp).
/*  2. Timing: forms sent less than MIN_FILL_MS after the form appeared.
/*  3. Rate limit: max RATE_MAX submissions per IP per RATE_WINDOW_MS.
/*  4. Cloudflare Turnstile: enforced only when TURNSTILE_SECRET_KEY is set.
/*************************************************************************/

const MIN_FILL_MS = 2500
const RATE_WINDOW_MS = 60_000
const RATE_MAX = 4

const hits = new Map<string, number[]>()

function clientIp(headers: Headers): string {
  return (
    headers.get("cf-connecting-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("x-real-ip") ||
    "unknown"
  )
}

function tooMany(ip: string): boolean {
  const now = Date.now()
  const recent = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS)
  recent.push(now)
  hits.set(ip, recent)
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (!times.some(t => now - t < RATE_WINDOW_MS)) hits.delete(key)
    }
  }
  return recent.length > RATE_MAX
}

async function turnstileOk(token: string, ip: string, secret: string): Promise<boolean> {
  try {
    const body = new URLSearchParams({ secret, response: token })
    if (ip !== "unknown") body.set("remoteip", ip)
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    })
    const json = (await res.json()) as { success?: boolean }
    return Boolean(json.success)
  } catch {
    return false
  }
}

export const formSpamGuard: CollectionBeforeValidateHook = async ({
  operation,
  req,
  data,
}) => {
  if (operation !== "create" || req.user) return data

  const headers = req.headers
  const ip = clientIp(headers)
  const reject = (reason: string, message: string) => {
    req.payload.logger.warn({ ip, reason }, "Form submission blocked")
    throw new APIError(message, 400)
  }

  if ((headers.get("x-agi-hp") || "").trim() !== "") {
    reject("honeypot", "Your message could not be sent.")
  }

  const elapsed = Number(headers.get("x-agi-elapsed"))
  if (!Number.isFinite(elapsed) || elapsed < MIN_FILL_MS) {
    reject("too-fast", "Please wait a moment, then send the form again.")
  }

  if (tooMany(ip)) {
    reject("rate-limit", "Too many forms sent. Please wait a minute and try again.")
  }

  const secret = process.env.TURNSTILE_SECRET_KEY
  if (secret) {
    const token = headers.get("x-agi-turnstile") || ""
    if (!token || !(await turnstileOk(token, ip, secret))) {
      reject("turnstile", "Please complete the security check, then send the form again.")
    }
  }

  return data
}
