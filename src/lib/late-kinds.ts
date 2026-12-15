export const LATE_KINDS = [
  { value: "late-morning", label: "Late in the morning", phrase: "arrived late in the morning" },
  { value: "late-break", label: "Late from break", phrase: "came back late from break" },
  { value: "late-lunch", label: "Late from lunch", phrase: "came back late from lunch" },
  { value: "leaving-early", label: "Leaving early", phrase: "is leaving school early" },
]

export function lateKind(value: unknown) {
  return LATE_KINDS.find(k => k.value === value) || LATE_KINDS[0]
}
