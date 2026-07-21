/**
 * Rejects a response that is materially English before it reaches persistence. Technology names
 * and code are intentionally ignored, while learner-facing prose must contain Russian text.
 */
export function hasRussianLearnerContent(value: unknown): boolean {
  const text = collectText(value)
  const cyrillic = (text.match(/\p{Script=Cyrillic}/gu) ?? []).length
  const latin = (text.match(/[A-Za-z]/g) ?? []).length
  return cyrillic >= 24 && cyrillic * 2 >= latin
}

function collectText(value: unknown, key = ""): string {
  if (typeof value === "string") return isTechnicalField(key) ? "" : value
  if (Array.isArray(value)) return value.map((entry) => collectText(entry, key)).join(" ")
  if (!value || typeof value !== "object") return ""
  return Object.entries(value)
    .map(([entryKey, entryValue]) => collectText(entryValue, entryKey))
    .join(" ")
}

function isTechnicalField(key: string) {
  return ["code", "language", "id", "temporaryId", "criterionId"].includes(key)
}
