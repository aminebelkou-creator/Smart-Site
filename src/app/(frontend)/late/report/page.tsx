import configPromise from "@payload-config"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { getPayload } from "payload"

import { isMonthKey, monthLabel, schoolNow } from "@/lib/late"
import { PrintButton } from "./print-button"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Late arrivals report",
  robots: { index: false, follow: false },
}

function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split("-").map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`
}

export default async function LateReportPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>
}) {
  const payload: any = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })
  const shell = "mx-auto max-w-5xl px-6 py-12"

  if (!user) {
    return (
      <main className={shell}>
        <h1 className="text-3xl font-semibold text-primary">Late arrivals report</h1>
        <p className="mt-4 text-primary-700">
          Administrators only. Please <a className="underline" href="/admin">sign in to /admin</a> first, then open this page again.
        </p>
      </main>
    )
  }

  const { month: param } = await searchParams
  const month = isMonthKey(param) ? param : schoolNow().monthKey

  const result = await payload.find({
    collection: "late-arrivals",
    where: { monthKey: { equals: month } },
    sort: "dateKey",
    limit: 2000,
    depth: 0,
    overrideAccess: true,
  })

  const students = new Map<string, { name: string; grade: string; email: string; entries: any[] }>()
  for (const doc of result.docs as any[]) {
    const key = doc.studentKey || `${doc.studentName}|${doc.parentEmail}`
    const entry = students.get(key) || {
      name: doc.studentName,
      grade: doc.grade || "",
      email: doc.parentEmail,
      entries: [],
    }
    entry.entries.push(doc)
    students.set(key, entry)
  }
  const list = Array.from(students.values()).sort(
    (a, b) => b.entries.length - a.entries.length || a.name.localeCompare(b.name),
  )

  return (
    <main className={shell}>
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3 text-sm">
          <a className="underline" href={`/late/report?month=${shiftMonth(month, -1)}`}>
            ← Previous
          </a>
          <a className="underline" href={`/late/report?month=${shiftMonth(month, 1)}`}>
            Next →
          </a>
        </div>
        <div className="flex gap-3">
          <a
            href={`/api/late/report?month=${month}`}
            className="rounded-lg border border-primary px-5 py-2 text-sm font-semibold text-primary"
          >
            Download CSV (Excel)
          </a>
          <PrintButton />
        </div>
      </div>

      <h1 className="mt-6 text-3xl font-semibold text-primary">
        Late arrivals: {monthLabel(month)}
      </h1>
      <p className="mt-2 text-primary-700">
        {result.docs.length} late arrival{result.docs.length === 1 ? "" : "s"} across {list.length} student
        {list.length === 1 ? "" : "s"}.
      </p>

      {list.length === 0 ? (
        <p className="mt-8 text-primary-700">No late arrivals recorded this month.</p>
      ) : (
        <table className="mt-8 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b-2 border-primary text-primary">
              <th className="py-2 pr-3">Student</th>
              <th className="py-2 pr-3">Grade</th>
              <th className="py-2 pr-3">Parent email</th>
              <th className="py-2 pr-3">Times late</th>
              <th className="py-2">Dates</th>
            </tr>
          </thead>
          <tbody>
            {list.map(s => (
              <tr key={`${s.name}|${s.email}`} className="border-b border-primary-100 align-top">
                <td className="py-2 pr-3 font-semibold">{s.name}</td>
                <td className="py-2 pr-3">{s.grade}</td>
                <td className="py-2 pr-3">{s.email}</td>
                <td className="py-2 pr-3 font-semibold">{s.entries.length}</td>
                <td className="py-2">
                  {s.entries
                    .map(e => `${e.dateKey.slice(8, 10)}/${e.dateKey.slice(5, 7)} ${e.arrivalTime || ""}`.trim())
                    .join(", ")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  )
}
