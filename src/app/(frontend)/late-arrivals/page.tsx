import configPromise from "@payload-config"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { getPayload } from "payload"

import { TEACHER_COOKIE, readSessionToken } from "@/lib/teacher-auth"
import { TeacherLoginForm } from "../teacher-resources/login-form"
import { TeacherLogoutButton } from "../teacher-resources/logout-button"
import { LateForm } from "./late-form"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Attendance",
  robots: { index: false, follow: false },
}

export default async function LateArrivalsPage() {
  const staffId = readSessionToken((await cookies()).get(TEACHER_COOKIE)?.value)
  const payload: any = await getPayload({ config: configPromise })

  let staff: any = null
  if (staffId) {
    try {
      staff = await payload.findByID({ collection: "teacher-access", id: staffId, depth: 0, overrideAccess: true })
    } catch {
      staff = null
    }
    if (staff && staff.active === false) staff = null
  }

  const shell = "mx-auto max-w-4xl px-6 py-12 md:py-20"

  if (!staff) {
    return (
      <main className={`${shell} text-center`}>
        <h1 className="text-4xl font-semibold text-primary">Attendance</h1>
        <p className="mt-4 text-lg text-primary-700">Staff only. Sign in with your AGI school email and passcode.</p>
        <TeacherLoginForm />
      </main>
    )
  }

  return (
    <main className={shell}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-semibold text-primary">Late or leaving early</h1>
        <TeacherLogoutButton />
      </div>
      <LateForm />
    </main>
  )
}
