import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

const sourceRoot = path.resolve("apps/web/src")
const allowedPathFragments = [
  `${path.sep}i18n${path.sep}`,
  `${path.sep}features${path.sep}presentation${path.sep}messages.ts`,
  `${path.sep}fixtures${path.sep}`,
  `${path.sep}demo-data${path.sep}`,
  `${path.sep}features${path.sep}demo${path.sep}data.ts`,
]

function isExcluded(file: string) {
  return (
    allowedPathFragments.some((fragment) => file.includes(fragment)) ||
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
    // A compact guardrail, not a parser: it intentionally reports obvious
    // Cyrillic UI literals for review while documented content stays excluded.
    if (/\p{Script=Cyrillic}/u.test(line)) {
      findings.push({
        file: path.relative(process.cwd(), file).replaceAll("\\", "/"),
        line: index + 1,
        excerpt: line.trim().slice(0, 140),
      })
    }
  })
}

if (findings.length === 0) {
  console.log("i18n check passed: no Cyrillic literals outside dictionary or allowed content paths.")
} else {
  console.error(`i18n check failed: ${findings.length} Cyrillic literal(s) require dictionary review.`)
  for (const finding of findings.slice(0, 80)) {
    console.error(`${finding.file}:${finding.line} ${finding.excerpt}`)
  }
  if (findings.length > 80) console.error(`… and ${findings.length - 80} more.`)
  process.exitCode = 1
}
