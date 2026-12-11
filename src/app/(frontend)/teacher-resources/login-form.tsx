"use client"

import { useState } from "react"

export function TeacherLoginForm() {
  const [email, setEmail] = useState("")
  const [passcode, setPasscode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const response = await fetch("/api/teacher/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, passcode }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.ok && result.ok) {
        window.location.reload()
        return
      }
      setError(result.error || "Sign-in failed. Please try again.")
    } catch {
      setError("Could not reach the server. Please try again.")
    }
    setBusy(false)
  }

  const field =
    "w-full rounded-lg border border-primary-200 bg-white px-4 py-3 text-base text-primary-900 outline-none focus:border-primary-500"

  return (
    <form onSubmit={submit} className="mx-auto mt-8 flex max-w-md flex-col gap-4 text-left">
      <label className="flex flex-col gap-1 text-sm font-medium text-primary-800">
        AGI school email
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          className={field}
          placeholder="name@americangroup-international.com"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-primary-800">
        Passcode
        <input
          type="password"
          required
          autoComplete="current-password"
          value={passcode}
          onChange={e => setPasscode(e.target.value)}
          className={field}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-primary px-6 py-3 text-base font-semibold text-white disabled:opacity-60"
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-sm text-primary-700">
        Don&apos;t have a passcode? Ask your AGI administrator.
      </p>
    </form>
  )
}
