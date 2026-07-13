import { z } from "zod"

export const aiOutputMetadataSchema = z.object({
  requestId: z.string().min(1),
  model: z.string().min(1),
  generatedAt: z.iso.datetime(),
})

export type AiOutputMetadata = z.infer<typeof aiOutputMetadataSchema>

export function parseAiOutput<TSchema extends z.ZodType>(schema: TSchema, output: unknown) {
  return schema.parse(output)
}
