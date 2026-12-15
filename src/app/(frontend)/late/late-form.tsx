"use client"

import { useState } from "react"

export function LateForm({ reasons, defaultTime }: { reasons: string[]; defaultTime: string }) {
  const [studentName, setStudentName] = useState("")
  const [grade, setGrade] = useState("")
  const [parentName, setParentName] = useState("")
  const [parentEmail, setParentEmail] = useState("")
  const [arrivalTime, setArrivalTime] = useState(defaultTime)
  const [reason, setReason] = useState(reasons[0] || "")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [done, setDone] = useState("")
  const [warn, setWarn] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    setDone("")
    try {
      const response = await fetch("/api/late", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentName, grade, parentName, parentEmail, arrivalTime, reason }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.status === 401) {
        window.location.reload()
        return
      }
      if (response.ok && result.ok) {
        setDone(result.message)
        setWarn(result.emailStatus !== "sent")
        setStudentName("")
        setGrade("")
        setParentName("")
        setParentEmail("")
        setReason(reasons[0] || "")
        setArrivalTime(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }))
      } else {
        setError(result.error || "Something went wrong. Please try again.")
      }
    } catch {
      setError("Could not reach the server. Please try again.")
    }
    setBusy(false)
  }

  const field =
    "w-full rounded-xl border border-primary-200 bg-white px-4 py-4 text-lg text-primary-900 outline-none focus:border-primary-500"
  const label = "flex flex-col gap-1 text-base font-medium text-primary-800"

  return (
    <form onSubmit={submit} className="mt-8 flex flex-col gap-5">
      {done && (
        <p
          role="status"
          className={`rounded-xl border p-4 text-base font-medium ${
            warn ? "border-amber-300 bg-amber-50 text-amber-900" : "border-green-300 bg-green-50 text-green-900"
          }`}
        >
          {done}
        </p>
      )}
      <label className={label}>
        Student name
        <input required value={studentName} onChange={e => setStudentName(e.target.value)} className={field} autoComplete="off" />
      </label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className={label}>
          Grade / class
          <input value={grade} onChange={e => setGrade(e.target.value)} className={field} autoComplete="off" />
        </label>
        <label className={label}>
          Arrival time
          <input type="time" required value={arrivalTime} onChange={e => setArrivalTime(e.target.value)} className={field} />
        </label>
      </div>
      <label className={label}>
        Parent / guardian name
        <input value={parentName} onChange={e => setParentName(e.target.value)} className={field} autoComplete="off" />
      </label>
      <label className={label}>
        Parent email
        <input
          type="email"
          required
          inputMode="email"
          value={parentEmail}
          onChange={e => setParentEmail(e.target.value)}
          className={field}
          autoComplete="off"
        />
      </label>
      <label className={label}>
        Reason
        <select value={reason} onChange={e => setReason(e.target.value)} className={field}>
          {reasons.map(r => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="text-base font-medium text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-primary px-6 py-5 text-lg font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Saving…" : "Mark late and email parent"}
      </button>
    </form>
  )
}
