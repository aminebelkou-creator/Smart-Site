import configPromise from "@payload-config"
import { promises as fs } from "fs"
import path from "path"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import { getPayload } from "payload"

import { teacherFilesDirectory } from "@/payload/collections/teacher-resources"
import { TEACHER_COOKIE, readSessionToken } from "@/lib/teacher-auth"

export const dynamic = "force-dynamic"

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const teacherId = readSessionToken((await cookies()).get(TEACHER_COOKIE)?.value)
  if (!teacherId) {
    return new NextResponse("Please sign in on the Teacher Resources page.", { status: 401 })
  }

  const payload: any = await getPayload({ config: configPromise })

  // the session must still belong to an active teacher
  let teacher: any = null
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
  if (!teacher || teacher.active === false) {
    return new NextResponse("Access has been removed.", { status: 403 })
  }

  let doc: any = null
  try {
    doc = await payload.findByID({
      collection: "teacher-resources",
      id,
      depth: 0,
      overrideAccess: true,
    })
  } catch {
    doc = null
  }
  if (!doc || doc.published === false || !doc.filename) {
    return new NextResponse("Not found", { status: 404 })
  }

  const filePath = path.join(teacherFilesDirectory, path.basename(String(doc.filename)))
  let data: Buffer
  try {
    data = await fs.readFile(filePath)
  } catch {
    return new NextResponse("File not found", { status: 404 })
  }

  const safeName = String(doc.filename).replace(/[^\w.\- ]+/g, "_")
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": doc.mimeType || "application/octet-stream",
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  })
}
