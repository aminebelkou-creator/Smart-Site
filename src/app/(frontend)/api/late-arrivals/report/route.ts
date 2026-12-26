import configPromise from "@payload-config"
import { headers } from "next/headers"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import { lateKind } from "@/lib/late-kinds"
import { userHasMinimumRole } from "@/payload/access/roles"

export const dynamic = "force-dynamic"

function csvCell(value: unknown): string {
  let s = value == null ? "" : String(value)
  // stop spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return `"${s.replace(/"/g, '""')}"`
}

export async function GET(request: Request) {
  const payload: any = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || !userHasMinimumRole(user, "admin")) return new NextResponse("Sign in to /admin first.", { status: 401 })

  const month = new URL(request.url).searchParams.get("month") || ""
  if (!/^\d{4}-\d{2}$/.test(month)) return new NextResponse("Use ?month=YYYY-MM", { status: 400 })

  const result = await payload.find({
    collection: "late-arrivals",
    where: { monthKey: { equals: month } },
    sort: "arrivedAt",
    limit: 2000,
    depth: 0,
    overrideAccess: true,
  })

  const header = ["Date and time", "Student", "Grade", "Parent", "Parent email", "Reason", "Late count this month", "Recorded by", "Parent emailed", "Type", "Parent confirmed", "Minutes late"]
  const rows = (result.docs as any[]).map(d => [
    new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Casablanca", dateStyle: "short", timeStyle: "short" }).format(new Date(d.arrivedAt)),
    d.studentName,
    d.grade,
    d.parentName,
    d.parentEmail,
    d.reason,
    d.monthCount,
    d.signedInBy,
    d.emailSent ? "Yes" : "No",
    lateKind(d.kind).label,
    d.parentConfirmedAt ? d.parentConfirmedAt : "Not yet",
    d.minutesLate,
  ])
  const csv = "﻿" + [header, ...rows].map(r => r.map(csvCell).join(",")).join("\r\n")

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="late-arrivals-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}
