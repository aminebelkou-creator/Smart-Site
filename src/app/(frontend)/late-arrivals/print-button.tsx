"use client"

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg border border-primary-300 px-5 py-2 text-sm font-semibold text-primary-800"
    >
      Print or save as PDF
    </button>
  )
}
