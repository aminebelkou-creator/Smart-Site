import path from "path"
import type { CollectionConfig } from "payload"
import { fileURLToPath } from "url"

import { authenticated } from "@/payload/access/authenticated"

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)
const mediaDirectory = process.env.SMARTSITE_MEDIA_DIRECTORY

// Private folder on the persistent media volume. Files here are only ever
// served by /api/teacher/file/[id] after a teacher has signed in.
export const teacherFilesDirectory = mediaDirectory
  ? path.join(mediaDirectory, "teacher-private")
  : path.resolve(dirname, "../../../.private/teacher-files")

export const TeacherResources: CollectionConfig = {
  slug: "teacher-resources",
  labels: { singular: "Teacher resource", plural: "Teacher resources" },
  access: {
    // admin users only: the public never reads files through Payload
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: "title",
    defaultColumns: ["title", "category", "published", "sortOrder"],
    group: "Teacher resources",
    description: "Documents teachers can download after signing in on /teacher-resources.",
  },
  upload: {
    staticDir: teacherFilesDirectory,
    disableLocalStorage: false,
    mimeTypes: [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/zip",
      "text/plain",
      "image/png",
      "image/jpeg",
    ],
  },
  fields: [
    { name: "title", type: "text", required: true },
    { name: "description", type: "textarea" },
    {
      name: "category",
      type: "text",
      admin: { description: 'Files with the same category are grouped together, e.g. "Lesson plans".' },
    },
    { name: "sortOrder", type: "number", defaultValue: 100 },
    { name: "published", type: "checkbox", defaultValue: true, label: "Visible to teachers" },
  ],
}
