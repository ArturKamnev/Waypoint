import { readdir, readFile } from "node:fs/promises"
import path from "node:path"

const sourceRoot = path.resolve("apps/web/src")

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

const findings: Array<{ file: string; line: number; excerpt: string }> = []

for (const file of await collectFiles(sourceRoot)) {
  const lines = (await readFile(file, "utf8")).split(/\r?\n/)
  if (!lines.some((line) => /^\s*["']use server["']\s*;?\s*$/.test(line))) continue

  lines.forEach((line, index) => {
    const trimmed = line.trim()
    if (
      trimmed.startsWith("export") &&
      !/^export\s+async\s+function\s+[A-Za-z_$][\w$]*/.test(trimmed)
    ) {
      findings.push({
        file: path.relative(process.cwd(), file).replaceAll("\\", "/"),
        line: index + 1,
        excerpt: trimmed.slice(0, 140),
      })
    }
  })
}

if (findings.length === 0) {
  console.log("server action export check passed: use-server modules export async functions only.")
} else {
  console.error(`server action export check failed: ${findings.length} invalid export(s).`)
  for (const finding of findings) {
    console.error(`${finding.file}:${finding.line} ${finding.excerpt}`)
  }
  process.exitCode = 1
}
