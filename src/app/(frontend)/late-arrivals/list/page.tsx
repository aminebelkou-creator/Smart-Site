import configPromise from "@payload-config"
import type { Metadata } from "next"
import { headers } from "next/headers"
import { getPayload } from "payload"

import { lateKind } from "@/lib/late-kinds"
import { userHasMinimumRole } from "@/payload/access/roles"
import { PrintButton } from "../print-button"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Attendance list",
  robots: { index: false, follow: false },
}

const TZ = "Africa/Casablanca"

function monthOptions(): string[] {
  const out: string[] = []
  const now = new Date()
  for (let i = 0; i < 12; i++) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 15))
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`)
  }
  return out
}

function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number)
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)))
}

export default async function AttendanceListPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const payload: any = await getPayload({ config: configPromise })
  const { user } = await payload.auth({ headers: await headers() })
  const shell = "mx-auto max-w-4xl px-6 py-12 md:py-20"

  if (!user || !userHasMinimumRole(user, "admin")) {
    return (
      <main className={`${shell} text-center`}>
        <h1 className="text-3xl font-semibold text-primary">Attendance list</h1>
        <p className="mt-4 text-lg text-primary-700">Sign in to the site admin first, then open this page again.</p>
        <a href="/admin" className="mt-6 inline-block rounded-lg bg-primary px-5 py-3 font-semibold text-white">Go to admin sign in</a>
      </main>
    )
  }

  const months = monthOptions()
  const requested = (await searchParams).month || ""
  const month = months.includes(requested) ? requested : months[0]

  const result = await payload.find({
    collection: "late-arrivals",
    where: { monthKey: { equals: month } },
    sort: "arrivedAt",
    limit: 2000,
    depth: 0,
    overrideAccess: true,
  })
  const docs = result.docs as any[]
  const lateDocs = docs.filter(d => d.kind !== "leaving-early")

  const totals = new Map<string, { name: string; grade: string; count: number }>()
  for (const d of lateDocs) {
    const key = `${String(d.studentName).toLowerCase()}|${d.parentEmail}`
    const cur = totals.get(key) || { name: d.studentName, grade: d.grade || "", count: 0 }
    cur.count += 1
    totals.set(key, cur)
  }
  const summary = Array.from(totals.values()).sort((a, b) => b.count - a.count)

  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, dateStyle: "short", timeStyle: "short" })

  return (
    <main className={shell}>
      <h1 className="text-4xl font-semibold text-primary print:hidden">Attendance list</h1>

      <section className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
          <h2 className="text-2xl font-semibold text-primary">Monthly list</h2>
          <form method="get" className="flex items-center gap-2">
            <select name="month" defaultValue={month} className="rounded-lg border border-primary-200 bg-white px-3 py-2">
              {months.map(m => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-lg border border-primary-300 px-4 py-2 text-sm font-semibold text-primary-800">
              Show
            </button>
          </form>
        </div>
        <h2 className="hidden text-2xl font-semibold print:block">American Group International: attendance, {monthLabel(month)}</h2>

        <div className="mt-4 flex flex-wrap gap-3 print:hidden">
          <a href={`/api/late-arrivals/report?month=${month}`} className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white">
            Download list (Excel/CSV)
          </a>
          <PrintButton />
        </div>

        {docs.length === 0 ? (
          <p className="mt-6 text-primary-700">Nothing recorded for {monthLabel(month)}.</p>
        ) : (
          <>
            <h3 className="mt-8 text-lg font-semibold text-primary">Totals per student</h3>
            <table className="mt-2 w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-primary-200">
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">Grade</th>
                  <th className="py-2">Times late</th>
                </tr>
              </thead>
              <tbody>
                {summary.map(s => (
                  <tr key={`${s.name}${s.grade}`} className="border-b border-primary-100">
                    <td className="py-2 pr-4">{s.name}</td>
                    <td className="py-2 pr-4">{s.grade}</td>
                    <td className="py-2">{s.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h3 className="mt-8 text-lg font-semibold text-primary">All records</h3>
            <table className="mt-2 w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-primary-200">
                  <th className="py-2 pr-4">When</th>
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Reason</th>
                  <th className="py-2 pr-4">No.</th>
                  <th className="py-2 pr-4">Parent emailed</th>
                  <th className="py-2">Parent confirmed</th>
                </tr>
              </thead>
              <tbody>
                {docs.map(d => (
                  <tr key={d.id} className="border-b border-primary-100">
                    <td className="py-2 pr-4">{fmt.format(new Date(d.arrivedAt))}</td>
                    <td className="py-2 pr-4">{d.studentName}</td>
                    <td className="py-2 pr-4">{lateKind(d.kind).label}</td>
                    <td className="py-2 pr-4">{d.reason}</td>
                    <td className="py-2 pr-4">{d.monthCount}</td>
                    <td className="py-2 pr-4">{d.emailSent ? "Yes" : "No"}</td>
                    <td className="py-2">{d.parentConfirmedAt ? fmt.format(new Date(d.parentConfirmedAt)) : "Not yet"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>
    </main>
  )
}
