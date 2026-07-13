import type { AiModelPrice } from "../router/types"

export function modelPricingKey(provider: string, model: string) {
  return `${provider}:${model}`
}

export function calculateEstimatedCostUsd(
  inputTokens: number,
  outputTokens: number,
  price: AiModelPrice | undefined,
) {
  if (!price) return 0

  return (
    (inputTokens / 1_000_000) * price.inputUsdPerMillionTokens +
    (outputTokens / 1_000_000) * price.outputUsdPerMillionTokens
  )
}
