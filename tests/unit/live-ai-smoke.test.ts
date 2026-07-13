import { randomUUID } from "node:crypto"
import { readFileSync } from "node:fs"

import { describe, expect, it } from "vitest"
import { z } from "zod"

import {
  AiRouter,
  OpenAiProvider,
  createAiRouterConfig,
  parseAiEnvironment,
  type AiRequestLog,
  type AiUsageStore,
  type AiUsageSummary,
} from "@learn2future/ai/server"

class EphemeralUsageStore implements AiUsageStore {
  readonly records: AiRequestLog[] = []

  async hasRequest(requestId: string) {
    return this.records.some((record) => record.requestId === requestId)
  }

  async getUserDailyUsage(): Promise<AiUsageSummary> {
    return { requestCount: 0, estimatedCostUsd: 0 }
  }

  async getGlobalDailyUsage(): Promise<AiUsageSummary> {
    return { requestCount: 0, estimatedCostUsd: 0 }
  }

  async record(request: AiRequestLog) {
    this.records.push(request)
  }
}

const liveSmokeEnabled = process.env.RUN_LIVE_AI_SMOKE === "true"

function loadLocalEnvironment() {
  const source = readFileSync(new URL("../../.env", import.meta.url), "utf8")

  for (const line of source.split(/\r?\n/u)) {
    if (!line || line.startsWith("#")) continue
    const separator = line.indexOf("=")
    if (separator < 1) continue

    const key = line.slice(0, separator).trim()
    const rawValue = line.slice(separator + 1).trim()
    const value = rawValue.replace(/^(["'])(.*)\1$/u, "$2")
    if (key && process.env[key] === undefined) process.env[key] = value
  }
}

describe.skipIf(!liveSmokeEnabled)("live OpenAI Alpha smoke", () => {
  it("makes one bounded structured request through the AI Router", async () => {
    loadLocalEnvironment()
    const environment = parseAiEnvironment(process.env)
    const config = createAiRouterConfig(environment)
    const openAiModel = Object.values(config.routingRules)
      .flatMap((rule) => [rule.primary, rule.fallback].filter(Boolean))
      .find((candidate) => candidate.provider === "openai")?.model

    expect(environment.OPENAI_API_KEY).toBeTruthy()
    expect(environment.AI_ENABLED).toBe(true)
    expect(environment.AI_KILL_SWITCH).toBe(false)
    expect(openAiModel).toBeTruthy()

    config.routingRules.goal_validation = {
      primary: { provider: "openai", model: openAiModel! },
    }
    config.limits.maxOutputTokens = Math.min(config.limits.maxOutputTokens, 64)

    const usageStore = new EphemeralUsageStore()
    const router = new AiRouter(config, {
      providers: [new OpenAiProvider(environment.OPENAI_API_KEY!)],
      usageStore,
    })
    const result = await router.execute({
      requestId: `alpha-live-smoke-${randomUUID()}`,
      userId: "alpha-live-smoke",
      taskType: "goal_validation",
      input: {
        messages: [
          {
            role: "system",
            content: 'Return only the JSON object {"ok":true}.',
          },
          {
            role: "user",
            content: "Confirm that structured JSON output is available.",
          },
        ],
      },
      outputSchema: z.object({ ok: z.literal(true) }),
    })

    expect(result.data).toEqual({ ok: true })
    expect(usageStore.records).toHaveLength(1)
    expect(usageStore.records[0]?.status).toBe("success")
  })
})
