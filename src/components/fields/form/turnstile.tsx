"use client"

import React, { useEffect, useRef } from "react"

// Public site key of the "AGI website forms" Turnstile widget (Cloudflare, managed mode).
// The matching secret lives only on the server (TURNSTILE_SECRET_KEY).
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGcB7psDtM01ssnw"

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id?: string) => void
  remove: (id?: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
let scriptPromise: Promise<void> | null = null

function loadScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve()
  if (window.turnstile) return Promise.resolve()
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script")
      s.src = SCRIPT_SRC
      s.async = true
      s.defer = true
      s.onload = () => resolve()
      s.onerror = () => {
        scriptPromise = null
        reject(new Error("turnstile load failed"))
      }
      document.head.appendChild(s)
    })
  }
  return scriptPromise
}

/** Renders the Turnstile check and reports its token (empty string when expired). */
export function Turnstile({
  onToken,
  resetKey,
}: {
  onToken: (token: string) => void
  resetKey?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const widgetId = useRef<string | undefined>(undefined)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken

  useEffect(() => {
    let cancelled = false
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile || widgetId.current) return
        widgetId.current = window.turnstile.render(ref.current, {
          sitekey: TURNSTILE_SITE_KEY,
          appearance: "interaction-only",
          callback: (token: string) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(""),
          "error-callback": () => onTokenRef.current(""),
        })
      })
      .catch(() => onTokenRef.current(""))
    return () => {
      cancelled = true
      if (widgetId.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetId.current)
        } catch {}
      }
      widgetId.current = undefined
    }
  }, [])

  useEffect(() => {
    if (resetKey && widgetId.current && window.turnstile) {
      onTokenRef.current("")
      window.turnstile.reset(widgetId.current)
    }
  }, [resetKey])

  return <div ref={ref} className="agi-turnstile mt-content" />
}
