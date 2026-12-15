"use client"

import { useState } from "react"

import { LATE_KINDS } from "@/lib/late-kinds"

const REASONS = ["Transport", "Illness", "Appointment", "Overslept", "Family reason", "No reason given", "Other"]

function nowLocalInput(): string {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export function LateForm() {
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [arrivedAt, setArrivedAt] = useState(nowLocalInput())

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form).entries())
    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch("/api/late-arrivals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, arrivedAt: new Date(arrivedAt).toISOString() }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.ok && result.ok) {
        setMessage({
          type: "ok",
          text: `Saved. Number ${result.monthCount} this month. ${
            result.emailSent ? "The parent has been emailed." : "The email could not be sent, the record is saved."
          }`,
        })
        form.reset()
        setArrivedAt(nowLocalInput())
        setTimeout(() => setMessage(null), 8000)
      } else if (response.status === 401) {
        window.location.reload()
      } else {
        setMessage({ type: "error", text: result.error || "Could not save. Please try again." })
      }
    } catch {
      setMessage({ type: "error", text: "Could not reach the server. Please try again." })
    }
    setBusy(false)
  }

  const field =
    "w-full rounded-lg border border-primary-200 bg-white px-4 py-3 text-lg text-primary-900 outline-none focus:border-primary-500"
  const label = "flex flex-col gap-1 text-sm font-medium text-primary-800"

  return (
    <form onSubmit={submit} className="mt-8 grid gap-4 md:grid-cols-2">
      <label className={label}>
        Student name
        <input name="studentName" required className={field} autoComplete="off" />
      </label>
      <label className={label}>
        Grade
        <input name="grade" required className={field} autoComplete="off" placeholder="e.g. Grade 8" />
      </label>
      <label className={label}>
        Parent or guardian name
        <input name="parentName" className={field} autoComplete="off" />
      </label>
      <label className={label}>
        Parent email
        <input name="parentEmail" type="email" required className={field} autoComplete="off" />
      </label>
      <fieldset className="grid gap-3 sm:grid-cols-2 md:col-span-2">
        <legend className="mb-2 text-sm font-medium text-primary-800">What is this?</legend>
        {LATE_KINDS.map(k => (
          <label key={k.value} className="flex items-center gap-3 rounded-lg border border-primary-200 bg-white px-4 py-4 text-lg text-primary-900">
            <input type="radio" name="kind" value={k.value} required className="h-5 w-5" />
            {k.label}
          </label>
        ))}
      </fieldset>
      <label className={label}>
        Date and time
        <input type="datetime-local" required value={arrivedAt} onChange={e => setArrivedAt(e.target.value)} className={field} />
      </label>
      <label className={label}>
        Reason
        <select name="reason" className={field} defaultValue="No reason given">
          {REASONS.map(r => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      {message && (
        <p
          role={message.type === "error" ? "alert" : "status"}
          className={`md:col-span-2 text-base font-medium ${message.type === "ok" ? "text-green-700" : "text-red-700"}`}
        >
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="md:col-span-2 rounded-lg bg-primary px-6 py-4 text-lg font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save and email parent"}
      </button>
    </form>
  )
}
