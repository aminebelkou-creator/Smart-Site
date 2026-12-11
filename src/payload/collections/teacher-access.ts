import type { CollectionBeforeChangeHook, CollectionConfig } from "payload"

import { isAdmin } from "@/payload/access/admin"
import { hashPasscode, isAgiEmail, normalizeEmail } from "@/lib/teacher-auth"

const prepare: CollectionBeforeChangeHook = ({ data }) => {
  if (typeof data?.email === "string") {
    data.email = normalizeEmail(data.email)
    if (!isAgiEmail(data.email)) {
      throw new Error('Teacher email must contain "agi" or end with @americangroup-international.com')
    }
  }
  if (typeof data?.passcode === "string" && data.passcode.trim()) {
    data.passcodeHash = hashPasscode(data.passcode.trim())
  }
  // never store the plain passcode
  if (data) delete data.passcode
  return data
}

export const TeacherAccess: CollectionConfig = {
  slug: "teacher-access",
  labels: { singular: "Teacher", plural: "Teachers" },
  access: {
    create: isAdmin,
    read: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  admin: {
    useAsTitle: "email",
    defaultColumns: ["email", "name", "active", "lastLogin"],
    group: "Teacher resources",
    description:
      "People allowed into the Teacher Resources page. Set a personal passcode for each teacher and give it to them. Type a new passcode to reset it.",
  },
  hooks: { beforeChange: [prepare] },
  fields: [
    { name: "email", type: "email", required: true, unique: true },
    { name: "name", type: "text" },
    {
      name: "passcode",
      type: "text",
      admin: { description: "Type the passcode to set or reset it. It is stored encrypted and cannot be shown again." },
    },
    { name: "active", type: "checkbox", defaultValue: true, label: "Allowed to sign in" },
    { name: "lastLogin", type: "date", admin: { readOnly: true, date: { pickerAppearance: "dayAndTime" } } },
    {
      name: "passcodeHash",
      type: "text",
      admin: { hidden: true },
      access: { read: () => false, update: () => false, create: () => false },
    },
  ],
}
