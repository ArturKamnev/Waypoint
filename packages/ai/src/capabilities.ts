export const AI_MODEL_CAPABILITIES = [
  "text",
  "structured_output",
  "tools",
  "reasoning",
  "russian",
  "production_allowed",
] as const

export type AiModelCapability = (typeof AI_MODEL_CAPABILITIES)[number]

const aliases: Record<string, AiModelCapability> = {
  text: "text",
  structured: "structured_output",
  structured_output: "structured_output",
  structuredoutput: "structured_output",
  json_schema: "structured_output",
  strict_json: "structured_output",
  tools: "tools",
  reasoning: "reasoning",
  russian: "russian",
  production_allowed: "production_allowed",
}

export function normalizeAiModelCapabilities(values: readonly string[]): AiModelCapability[] {
  return [
    ...new Set(
      values
        .map((value) => aliases[value.trim().toLowerCase()])
        .filter((value): value is AiModelCapability => value !== undefined),
    ),
  ]
}
