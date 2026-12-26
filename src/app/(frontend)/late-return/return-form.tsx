"use client"

import { useState } from "react"

const CHOICES = [
  { value: "late-break", label: "Break time" },
  { value: "late-lunch", label: "Lunch" },
]

function localDate(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
}

export function ReturnForm() {
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = Object.fromEntries(new FormData(form).entries())
    const localDay = localDate()
    setBusy(true)
    setMessage(null)
    try {
      const response = await fetch("/api/late-arrivals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, localDay, arrivedAt: new Date(`${localDay}T${data.localTime}`).toISOString() }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.ok && result.ok) {
        form.reset()
        setMessage(
          result.emailSent
            ? { ok: true, text: "Sent to your parent. Thank you." }
            : { ok: false, text: "Saved, but the email was not sent. Please tell a staff member." },
        )
      } else if (response.status === 401) {
        window.location.reload()
      } else {
        setMessage({ ok: false, text: result.error || "Could not send. Please try again." })
      }
    } catch {
      setMessage({ ok: false, text: "No connection. Please tell a staff member." })
    }
    setBusy(false)
  }

  const field =
    "w-full rounded-lg border border-primary-200 bg-white px-4 py-3 text-lg text-primary-900 outline-none focus:border-primary-500"
  const label = "flex flex-col gap-1 text-base font-medium text-primary-800"

  return (
    <form onSubmit={submit} autoComplete="off" className="mt-8 grid grid-cols-2 gap-5">
      <label className={`${label} col-span-2`}>
        Student name
        <input name="studentName" required maxLength={200} className={field} autoComplete="off" />
      </label>
      <label className={`${label} col-span-2`}>
        Grade
        <input name="grade" required maxLength={40} className={field} autoComplete="off" />
      </label>
      <fieldset className="col-span-2 grid grid-cols-2 gap-5">
        <legend className="mb-2 text-base font-medium text-primary-800">Late back from</legend>
        {CHOICES.map(c => (
          <label key={c.value} className="flex items-center gap-3 rounded-lg border border-primary-200 bg-white px-4 py-4 text-lg text-primary-900">
            <input type="radio" name="kind" value={c.value} required className="h-6 w-6" />
            {c.label}
          </label>
        ))}
      </fieldset>
      <label className={label}>
        Time
        <input name="localTime" type="time" required className={field} />
      </label>
      <label className={label}>
        Minutes late
        <input name="minutesLate" type="number" inputMode="numeric" min={1} max={300} required className={field} />
      </label>
      <label className={`${label} col-span-2`}>
        Parent email
        <input name="parentEmail" type="email" required className={field} autoComplete="off" />
      </label>
      {message && (
        <p role={message.ok ? "status" : "alert"} className={`col-span-2 text-lg font-medium ${message.ok ? "text-green-700" : "text-red-700"}`}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={busy} className="col-span-2 rounded-lg bg-primary px-6 py-4 text-lg font-semibold text-white disabled:opacity-60">
        {busy ? "Sending…" : "Send to parent"}
      </button>
    </form>
  )
}
