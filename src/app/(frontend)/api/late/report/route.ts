import configPromise from "@payload-config"
import { headers } from "next/headers"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import { isMonthKey, schoolNow } from "@/lib/late"

export const dynamic = "force-dynamic"

const csvCell = (value: unknown) => {
  let text = String(value ?? "")
  // stop spreadsheet formulas from running
  if (/^[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export async function GET(request: Request) {
  const payload: any = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user) {
    return NextResponse.json({ error: "Sign in to /admin first." }, { status: 401 })
  }

  const param = new URL(request.url).searchParams.get("month")
  const month = isMonthKey(param) ? param : schoolNow().monthKey

  const result = await payload.find({
    collection: "late-arrivals",
    where: { monthKey: { equals: month } },
    sort: "dateKey",
    limit: 2000,
    depth: 0,
    overrideAccess: true,
  })

  const rows = [
    ["Student", "Grade", "Parent", "Parent email", "Date", "Arrival time", "Reason", "Late count this month", "Recorded by", "Email"],
    ...result.docs.map((d: any) => [
      d.studentName,
      d.grade,
      d.parentName,
      d.parentEmail,
      d.dateKey,
      d.arrivalTime,
      d.reason,
      d.monthCount,
      d.recordedBy,
      d.emailStatus,
    ]),
  ]
  const csv = rows.map(r => r.map(csvCell).join(",")).join("\r\n")

  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="late-arrivals-${month}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}
