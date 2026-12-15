import type { CollectionConfig } from "payload"

import { isAdmin } from "@/payload/access/admin"

export const LateArrivals: CollectionConfig = {
  slug: "late-arrivals",
  labels: { singular: "Late arrival", plural: "Late arrivals" },
  access: {
    create: isAdmin,
    read: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  admin: {
    useAsTitle: "studentName",
    defaultColumns: ["studentName", "grade", "arrivedAt", "reason", "monthCount", "emailSent"],
    group: "Attendance",
    description:
      "Every late arrival recorded on the staff tablet form (/late-arrivals). Parents are emailed automatically.",
  },
  fields: [
    { name: "studentName", type: "text", required: true, index: true },
    { name: "grade", type: "text" },
    { name: "parentName", type: "text" },
    { name: "parentEmail", type: "email", required: true },
    { name: "arrivedAt", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
    { name: "reason", type: "text" },
    { name: "signedInBy", type: "text", admin: { description: "Staff member who recorded it" } },
    { name: "monthKey", type: "text", index: true, admin: { description: "YYYY-MM, used for the monthly report" } },
    { name: "monthCount", type: "number", admin: { description: "Late arrivals this month, including this one" } },
    { name: "emailSent", type: "checkbox", defaultValue: false },
  ],
}
