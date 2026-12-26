import configPromise from "@payload-config"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { getPayload } from "payload"

import { TEACHER_COOKIE, readSessionToken } from "@/lib/teacher-auth"
import { TeacherLoginForm } from "../teacher-resources/login-form"
import { ReturnForm } from "./return-form"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Late back to school",
  robots: { index: false, follow: false },
}

export default async function LateReturnPage() {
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

  if (!staff) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-12 text-center">
        <h1 className="text-4xl font-semibold text-primary">Late back to school</h1>
        <p className="mt-4 text-lg text-primary-700">Staff: sign in once on this tablet with your AGI school email and passcode.</p>
        <TeacherLoginForm />
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-4xl font-semibold text-primary">I have arrived late back to the school</h1>
      <ReturnForm />
    </main>
  )
}
