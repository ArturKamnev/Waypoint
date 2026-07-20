import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

const sourceRoot = path.resolve("apps/web/src")
const allowedDirectories = [path.join(sourceRoot, "i18n")]
const allowedFiles = new Set([
  path.join(sourceRoot, "features", "presentation", "messages.ts"),
  // Prepared bilingual material is intentionally not UI copy.
  path.join(sourceRoot, "features", "demo", "data.ts"),
  // Locale instruction and deterministic AI-content templates are not UI copy.
  path.join(sourceRoot, "features", "ai", "locale.ts"),
  path.join(sourceRoot, "features", "interviews", "goal-validation-fallback.factory.ts"),
  path.join(sourceRoot, "features", "interviews", "learning-profile-fallback.factory.ts"),
  path.join(sourceRoot, "features", "roadmaps", "roadmap-fallback.factory.ts"),
  path.join(sourceRoot, "features", "lessons", "lesson-fallback.factory.ts"),
  path.join(sourceRoot, "features", "practice", "practice-fallback.factory.ts"),
  // These are deterministic backend content templates; they select RU/EN at runtime.
  path.join(sourceRoot, "features", "evaluations", "evaluation.service.ts"),
  // This module is the centralized persisted-enum formatter, not page-local UI copy.
  path.join(sourceRoot, "features", "presentation", "vocabulary.ts"),
  path.join(sourceRoot, "features", "presentation", "locale.ts"),
  // Character classes and validation-contract messages are never rendered directly.
  path.join(sourceRoot, "features", "ai", "russian-content.ts"),
  path.join(sourceRoot, "features", "auth", "schemas.ts"),
  path.join(sourceRoot, "features", "interviews", "interview.schemas.ts"),
])

function isExcluded(file: string) {
  return (
    allowedDirectories.some((directory) => file.startsWith(`${directory}${path.sep}`)) ||
    allowedFiles.has(file) ||
    file.endsWith(".prompts.ts") ||
    file.includes(".test.") ||
    file.includes(".spec.")
  )
}

async function collectFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const target = path.join(directory, entry.name)
      if (entry.isDirectory()) return collectFiles(target)
      return /\.(?:ts|tsx)$/.test(entry.name) ? [target] : []
    }),
  )
  return nested.flat()
}

const files = await collectFiles(sourceRoot)
const findings: Array<{ file: string; line: number; excerpt: string }> = []

for (const file of files) {
  if (isExcluded(file)) continue
  const lines = (await readFile(file, "utf8")).split(/\r?\n/)
  lines.forEach((line, index) => {
    const trimmed = line.trim()
    // A compact guardrail, not a parser: comments are not UI copy, while
    // obvious Cyrillic literals elsewhere remain reviewable by file and line.
    if (!trimmed.startsWith("//") && !trimmed.startsWith("*") && /\p{Script=Cyrillic}/u.test(line)) {
      findings.push({
        file: path.relative(process.cwd(), file).replaceAll("\\", "/"),
        line: index + 1,
        excerpt: line.trim().slice(0, 140),
      })
    }
  })
}

if (findings.length === 0) {
  console.log(
    "i18n check passed: no Cyrillic literals outside dictionary or allowed content paths.",
  )
} else {
  console.error(
    `i18n check failed: ${findings.length} Cyrillic literal(s) require dictionary review.`,
  )
  for (const finding of findings.slice(0, 80)) {
    console.error(`${finding.file}:${finding.line} ${finding.excerpt}`)
  }
  if (findings.length > 80) console.error(`… and ${findings.length - 80} more.`)
  process.exitCode = 1
}
