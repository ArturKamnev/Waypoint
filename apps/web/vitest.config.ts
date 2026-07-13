import { fileURLToPath } from "node:url"

import { defineConfig } from "vitest/config"

export default defineConfig({
  resolve: {
    alias: {
      "@learn2future/ai/server": fileURLToPath(
        new URL("../../packages/ai/src/server.ts", import.meta.url),
      ),
      "@learn2future/ai": fileURLToPath(new URL("../../packages/ai/src/index.ts", import.meta.url)),
      "@learn2future/billing": fileURLToPath(
        new URL("../../packages/billing/src/index.ts", import.meta.url),
      ),
      "@learn2future/core": fileURLToPath(
        new URL("../../packages/core/src/index.ts", import.meta.url),
      ),
      "@learn2future/database": fileURLToPath(
        new URL("../../packages/database/src/index.ts", import.meta.url),
      ),
      "server-only": fileURLToPath(
        new URL("../../packages/database/node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    environment: "node",
    include: ["../../tests/unit/**/*.test.ts"],
    coverage: {
      reporter: ["text", "json", "html"],
    },
  },
})
