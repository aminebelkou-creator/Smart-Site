import type { Metadata } from "next"

import { LATE_REASONS, getTeacher, schoolNow } from "@/lib/late"
import { TeacherLoginForm } from "../teacher-resources/login-form"
import { TeacherLogoutButton } from "../teacher-resources/logout-button"
import { LateForm } from "./late-form"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Late arrivals",
  robots: { index: false, follow: false },
}

export default async function LatePage() {
  const teacher = await getTeacher()
  const shell = "mx-auto max-w-2xl px-6 py-12 md:py-16"

  if (!teacher) {
    return (
      <main className={`${shell} text-center`}>
        <h1 className="text-4xl font-semibold text-primary">Late arrivals</h1>
        <p className="mt-4 text-lg text-primary-700">
          Staff only. Sign in with your AGI school email and passcode.
        </p>
        <TeacherLoginForm />
      </main>
    )
  }

  return (
    <main className={shell}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold text-primary">Late arrivals</h1>
          <p className="mt-2 text-primary-700">Signed in as {teacher.name || teacher.email}</p>
        </div>
        <TeacherLogoutButton />
      </div>
      <p className="mt-6 text-primary-700">
        Fill this in when a student arrives late. The parent is emailed straight away with the
        number of times their child has been late this month.
      </p>
      <LateForm reasons={LATE_REASONS} defaultTime={schoolNow().time} />
    </main>
  )
}
