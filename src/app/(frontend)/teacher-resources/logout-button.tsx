"use client"

export function TeacherLogoutButton() {
  return (
    <button
      type="button"
      className="rounded-lg border border-primary-300 px-4 py-2 text-sm font-semibold text-primary-800"
      onClick={async () => {
        await fetch("/api/teacher/logout", { method: "POST" })
        window.location.reload()
      }}
    >
      Sign out
    </button>
  )
}
