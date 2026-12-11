import configPromise from "@payload-config"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { getPayload } from "payload"

import { TEACHER_COOKIE, readSessionToken } from "@/lib/teacher-auth"
import { TeacherLoginForm } from "./login-form"
import { TeacherLogoutButton } from "./logout-button"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Teacher Resources",
  robots: { index: false, follow: false },
}

export default async function TeacherResourcesPage() {
  const teacherId = readSessionToken((await cookies()).get(TEACHER_COOKIE)?.value)
  const payload: any = await getPayload({ config: configPromise })

  let teacher: any = null
  if (teacherId) {
    try {
      teacher = await payload.findByID({
        collection: "teacher-access",
        id: teacherId,
        depth: 0,
        overrideAccess: true,
      })
    } catch {
      teacher = null
    }
    if (teacher && teacher.active === false) teacher = null
  }

  const shell = "mx-auto max-w-4xl px-6 py-16 md:py-24"

  if (!teacher) {
    return (
      <main className={`${shell} text-center`}>
        <h1 className="text-4xl font-semibold text-primary">Teacher Resources</h1>
        <p className="mt-4 text-lg text-primary-700">
          Sign in with your AGI school email and your personal passcode to download teaching documents.
        </p>
        <TeacherLoginForm />
      </main>
    )
  }

  const result = await payload.find({
    collection: "teacher-resources",
    where: { published: { not_equals: false } },
    sort: "sortOrder",
    limit: 500,
    depth: 0,
    overrideAccess: true,
  })

  const groups = new Map<string, any[]>()
  for (const doc of result.docs as any[]) {
    const key = (doc.category || "General").trim() || "General"
    groups.set(key, [...(groups.get(key) || []), doc])
  }

  return (
    <main className={shell}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-semibold text-primary">Teacher Resources</h1>
          <p className="mt-2 text-primary-700">
            Signed in as {teacher.name || teacher.email}
          </p>
        </div>
        <TeacherLogoutButton />
      </div>

      {groups.size === 0 && (
        <p className="mt-10 text-primary-700">No documents have been added yet. Please check back soon.</p>
      )}

      {Array.from(groups.entries()).map(([category, docs]) => (
        <section key={category} className="mt-10">
          <h2 className="mb-4 text-2xl font-semibold text-primary">{category}</h2>
          <ul className="flex flex-col gap-3">
            {docs.map(doc => (
              <li
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary-100 bg-white p-5"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-primary-900">{doc.title}</p>
                  {doc.description && <p className="mt-1 text-sm text-primary-700">{doc.description}</p>}
                </div>
                <a
                  href={`/api/teacher/file/${doc.id}`}
                  className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white"
                >
                  Download
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
