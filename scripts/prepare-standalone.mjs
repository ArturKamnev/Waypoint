import { cp, mkdir } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const webRoot = path.join(repositoryRoot, "apps", "web")
const standaloneWebRoot = path.join(webRoot, ".next", "standalone", "apps", "web")

await mkdir(path.join(standaloneWebRoot, ".next"), { recursive: true })
await cp(path.join(webRoot, ".next", "static"), path.join(standaloneWebRoot, ".next", "static"), {
  recursive: true,
})

await cp(path.join(webRoot, "public"), path.join(standaloneWebRoot, "public"), {
  recursive: true,
})

console.log("Standalone Next.js static and public assets prepared.")
