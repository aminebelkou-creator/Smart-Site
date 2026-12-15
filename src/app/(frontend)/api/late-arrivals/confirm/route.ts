import configPromise from "@payload-config"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import { getServerSideURL } from "@/lib/get-url"
import { lateKind } from "@/lib/late-kinds"

export const dynamic = "force-dynamic"

const SCHOOL_EMAIL = "americanschoolagadir@gmail.com"

function esc(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}

// A button press (POST), so that email scanners opening the link do not count as a confirmation.
export async function POST(request: Request) {
  const form = await request.formData()
  const token = String(form.get("token") || "")
  const back = (state: string) => NextResponse.redirect(`${getServerSideURL()}/late-arrivals/confirm?state=${state}`, 303)
  if (!/^[0-9a-f-]{36}$/.test(token)) return back("invalid")

  const payload: any = await getPayload({ config: configPromise })
  const found = await payload.find({
    collection: "late-arrivals",
    where: { confirmToken: { equals: token } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const doc = found.docs[0]
  if (!doc) return back("invalid")
  if (doc.parentConfirmedAt) return back("done")

  const now = new Date()
  await payload.update({
    collection: "late-arrivals",
    id: doc.id,
    data: { parentConfirmedAt: now.toISOString() },
    overrideAccess: true,
  })

  const format = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", dateStyle: "medium", timeStyle: "short" })
  try {
    await payload.sendEmail({
      to: SCHOOL_EMAIL,
      subject: `Parent confirmed: ${doc.studentName}`,
      html: `<p>The parent of <strong>${esc(String(doc.studentName))}</strong> (${esc(String(doc.parentEmail))}) confirmed on ${esc(format.format(now))} that they received the message.</p>
<p>${esc(lateKind(doc.kind).label)}, ${esc(format.format(new Date(doc.arrivedAt)))}.</p>`,
    })
  } catch (error) {
    payload.logger?.error?.(`Parent confirmation email failed: ${(error as Error)?.message}`)
  }
  return back("done")
}
