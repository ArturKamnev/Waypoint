import type { ObjectiveEvaluationConfig } from "./evaluation.schemas"

export type EvaluationToolResult = {
  tool: string
  status: "completed" | "tool_unavailable"
  confidence: number
  evidence: Record<string, unknown>
  errorCode?: "tool_unavailable"
}
export type EvaluationToolInput = {
  submission: { structuredAnswers: Record<string, string> | null; textContent: string | null }
  config: ObjectiveEvaluationConfig | null
}
export interface EvaluationTool {
  readonly name: string
  evaluate(input: EvaluationToolInput): Promise<EvaluationToolResult>
}

export class ObjectiveAnswerTool implements EvaluationTool {
  readonly name = "objective_answer"
  async evaluate(input: EvaluationToolInput): Promise<EvaluationToolResult> {
    if (!input.config) return unavailable(this.name)
    const answers =
      input.submission.structuredAnswers ??
      (input.submission.textContent ? { answer: input.submission.textContent } : {})
    const entries = Object.entries(input.config.expectedAnswers)
    const checks = entries.map(([key, expected]) => {
      const actual = answers[key] ?? (entries.length === 1 ? (answers.answer ?? "") : "")
      const accepted = Array.isArray(expected) ? expected : [expected]
      return {
        key,
        matched: accepted.some((value) => normalize(value) === normalize(actual)),
        actual: actual ? "provided" : "missing",
      }
    })
    const correct = checks.filter((check) => check.matched).length
    const score = entries.length ? Math.round((correct / entries.length) * 100) : 0
    const passed = input.config.allowPartialMatch ? correct > 0 : correct === entries.length
    return {
      tool: this.name,
      status: "completed",
      confidence: 1,
      evidence: { mode: input.config.mode, correct, total: entries.length, score, passed, checks },
    }
  }
}

class UnavailableTool implements EvaluationTool {
  constructor(readonly name: string) {}
  async evaluate(): Promise<EvaluationToolResult> {
    return unavailable(this.name)
  }
}
export class EvaluationToolRegistry {
  private readonly tools: Record<string, EvaluationTool>
  constructor(
    flags: Partial<Record<"objective" | "code" | "formula" | "file" | "image", boolean>> = {},
  ) {
    this.tools = {
      objective:
        flags.objective === false
          ? new UnavailableTool("objective_answer")
          : new ObjectiveAnswerTool(),
      code: new UnavailableTool("code_execution"),
      formula: new UnavailableTool("formula_check"),
      file: new UnavailableTool("file_analysis"),
      image: new UnavailableTool("image_analysis"),
    }
  }
  get(name: "objective" | "code" | "formula" | "file" | "image") {
    return this.tools[name]
  }
}
function unavailable(tool: string): EvaluationToolResult {
  return {
    tool,
    status: "tool_unavailable",
    confidence: 0,
    evidence: {},
    errorCode: "tool_unavailable",
  }
}
function normalize(value: string) {
  return value.trim().toLocaleLowerCase()
}
