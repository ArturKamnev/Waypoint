export function shouldShowPracticeReadyNotice(code?: string) {
  return Boolean(code && code !== "PRACTICE_FALLBACK_APPLIED")
}
