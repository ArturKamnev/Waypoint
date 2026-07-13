import path from "node:path"
import { fileURLToPath } from "node:url"

import type { NextConfig } from "next"

const workspaceRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: workspaceRoot,
  reactStrictMode: true,
  turbopack: {
    root: workspaceRoot,
  },
  transpilePackages: [
    "@learn2future/ai",
    "@learn2future/billing",
    "@learn2future/core",
    "@learn2future/database",
    "@learn2future/ui",
  ],
}

export default nextConfig
