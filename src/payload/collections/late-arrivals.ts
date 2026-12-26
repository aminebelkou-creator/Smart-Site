import type { CollectionConfig } from "payload"

import { LATE_KINDS } from "@/lib/late-kinds"
import { isAdmin } from "@/payload/access/admin"

export const LateArrivals: CollectionConfig = {
  slug: "late-arrivals",
  labels: { singular: "Attendance record", plural: "Attendance records" },
  access: {
    create: isAdmin,
    read: isAdmin,
    update: isAdmin,
    delete: isAdmin,
  },
  admin: {
    useAsTitle: "studentName",
    defaultColumns: ["studentName", "grade", "kind", "arrivedAt", "monthCount", "emailSent", "parentConfirmedAt"],
    group: "Attendance",
    description:
      "Every late arrival and early leave recorded on the staff tablet form (/late-arrivals). Parents are emailed automatically.",
  },
  fields: [
    { name: "studentName", type: "text", required: true, index: true },
    { name: "grade", type: "text" },
    {
      name: "kind",
      type: "select",
      defaultValue: "late-morning",
      options: LATE_KINDS.map(k => ({ label: k.label, value: k.value })),
    },
    { name: "parentName", type: "text" },
    { name: "parentEmail", type: "email", required: true },
    { name: "arrivedAt", type: "date", required: true, admin: { date: { pickerAppearance: "dayAndTime" } } },
    { name: "minutesLate", type: "number", min: 0 },
    { name: "reason", type: "text" },
    { name: "signedInBy", type: "text", admin: { description: "Staff member who recorded it" } },
    { name: "monthKey", type: "text", index: true, admin: { description: "YYYY-MM, used for the monthly report" } },
    { name: "monthCount", type: "number", admin: { description: "Late arrivals this month, including this one" } },
    { name: "emailSent", type: "checkbox", defaultValue: false },
    { name: "confirmToken", type: "text", index: true, admin: { hidden: true } },
    { name: "parentConfirmedAt", type: "date", admin: { date: { pickerAppearance: "dayAndTime" } } },
  ],
}
