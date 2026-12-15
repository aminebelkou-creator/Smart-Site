import type { CollectionConfig } from "payload"

import { authenticated } from "@/payload/access/authenticated"

// Every late arrival logged on the /late tablet page. Only signed-in admin
// users can read it; the public and teachers never read it through Payload.
export const LateArrivals: CollectionConfig = {
  slug: "late-arrivals",
  labels: { singular: "Late arrival", plural: "Late arrivals" },
  access: {
    create: authenticated,
    read: authenticated,
    update: authenticated,
    delete: authenticated,
  },
  admin: {
    useAsTitle: "studentName",
    defaultColumns: ["studentName", "dateKey", "arrivalTime", "monthCount", "emailStatus"],
    group: "Attendance",
    description:
      "Students logged as late on /late. Monthly report: /late/report (sign in to /admin first).",
  },
  defaultSort: "-createdAt",
  fields: [
    { name: "studentName", type: "text", required: true },
    { name: "grade", type: "text" },
    { name: "parentName", type: "text" },
    { name: "parentEmail", type: "email", required: true },
    { name: "dateKey", type: "text", required: true, index: true, admin: { description: "YYYY-MM-DD" } },
    { name: "monthKey", type: "text", required: true, index: true, admin: { description: "YYYY-MM" } },
    { name: "arrivalTime", type: "text", admin: { description: "HH:MM" } },
    { name: "reason", type: "text" },
    { name: "recordedBy", type: "text" },
    { name: "studentKey", type: "text", index: true, admin: { hidden: true } },
    { name: "monthCount", type: "number", admin: { description: "How many times late this month, including this one" } },
    {
      name: "emailStatus",
      type: "select",
      defaultValue: "pending",
      options: [
        { label: "Pending", value: "pending" },
        { label: "Sent", value: "sent" },
        { label: "Failed", value: "failed" },
      ],
    },
    { name: "emailError", type: "text" },
  ],
}
