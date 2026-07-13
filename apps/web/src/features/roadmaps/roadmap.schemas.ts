import {
  ROADMAP_DIFFICULTIES,
  ROADMAP_EDGE_TYPES,
  ROADMAP_NODE_TYPES,
  validateRoadmapGraph,
} from "@learn2future/core"
import { z } from "zod"

const temporaryIdSchema = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9_-]+$/)
  .min(1)
  .max(80)

export const roadmapNodeOutputSchema = z
  .object({
    temporaryId: temporaryIdSchema,
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().min(10).max(600),
    learningOutcome: z.string().trim().min(5).max(240),
    difficulty: z.enum(ROADMAP_DIFFICULTIES),
    estimatedMinutes: z.number().int().min(15).max(2400),
    type: z.enum(ROADMAP_NODE_TYPES),
    orderIndex: z.number().int().min(0).max(99),
  })
  .strict()

export const roadmapEdgeOutputSchema = z
  .object({
    sourceTemporaryId: temporaryIdSchema,
    targetTemporaryId: temporaryIdSchema,
    type: z.enum(ROADMAP_EDGE_TYPES),
  })
  .strict()

export const roadmapGenerationOutputSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().min(10).max(2000),
    estimatedWeeks: z.number().int().min(1).max(104),
    nodes: z.array(roadmapNodeOutputSchema).min(8).max(15),
    edges: z.array(roadmapEdgeOutputSchema).max(80),
  })
  .strict()
  .superRefine((roadmap, context) => {
    const validation = validateRoadmapGraph({
      nodes: roadmap.nodes.map((node) => ({
        id: node.temporaryId,
        title: node.title,
        type: node.type,
        orderIndex: node.orderIndex,
      })),
      edges: roadmap.edges.map((edge) => ({
        sourceId: edge.sourceTemporaryId,
        targetId: edge.targetTemporaryId,
        type: edge.type,
      })),
    })
    for (const issue of validation.issues) context.addIssue({ code: "custom", message: issue })
  })

export const roadmapIdSchema = z.uuid("Некорректный идентификатор учебного плана.")

export const roadmapDetailsSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(2000),
})

export const editableRoadmapNodeSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(10).max(2000),
  learningOutcome: z.string().trim().min(5).max(1000),
  difficulty: z.enum(ROADMAP_DIFFICULTIES),
  estimatedMinutes: z.number().int().min(15).max(2400),
  type: z.enum(ROADMAP_NODE_TYPES),
  orderIndex: z.number().int().min(0).max(99),
  positionX: z.number().finite().min(-10000).max(10000),
  positionY: z.number().finite().min(-10000).max(10000),
})

export const roadmapNodePositionSchema = z.object({
  positionX: z.number().finite().min(-10000).max(10000),
  positionY: z.number().finite().min(-10000).max(10000),
})

export const editableRoadmapEdgeSchema = z.object({
  sourceNodeId: roadmapIdSchema,
  targetNodeId: roadmapIdSchema,
  type: z.enum(ROADMAP_EDGE_TYPES),
})

export type RoadmapGenerationOutput = z.output<typeof roadmapGenerationOutputSchema>
export type EditableRoadmapNodeInput = z.output<typeof editableRoadmapNodeSchema>

export const roadmapJsonSchema: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["title", "description", "estimatedWeeks", "nodes", "edges"],
  properties: {
    title: { type: "string", minLength: 2, maxLength: 160 },
    description: { type: "string", minLength: 10, maxLength: 2000 },
    estimatedWeeks: { type: "integer", minimum: 1, maximum: 104 },
    nodes: {
      type: "array",
      minItems: 8,
      maxItems: 15,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "temporaryId",
          "title",
          "description",
          "learningOutcome",
          "difficulty",
          "estimatedMinutes",
          "type",
          "orderIndex",
        ],
        properties: {
          temporaryId: { type: "string", pattern: "^[a-zA-Z0-9_-]+$", minLength: 1, maxLength: 80 },
          title: { type: "string", minLength: 2, maxLength: 160 },
          description: { type: "string", minLength: 10, maxLength: 600 },
          learningOutcome: { type: "string", minLength: 5, maxLength: 240 },
          difficulty: { type: "string", enum: ROADMAP_DIFFICULTIES },
          estimatedMinutes: { type: "integer", minimum: 15, maximum: 2400 },
          type: { type: "string", enum: ROADMAP_NODE_TYPES },
          orderIndex: { type: "integer", minimum: 0, maximum: 99 },
        },
      },
    },
    edges: {
      type: "array",
      maxItems: 80,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["sourceTemporaryId", "targetTemporaryId", "type"],
        properties: {
          sourceTemporaryId: {
            type: "string",
            pattern: "^[a-zA-Z0-9_-]+$",
            minLength: 1,
            maxLength: 80,
          },
          targetTemporaryId: {
            type: "string",
            pattern: "^[a-zA-Z0-9_-]+$",
            minLength: 1,
            maxLength: 80,
          },
          type: { type: "string", enum: ROADMAP_EDGE_TYPES },
        },
      },
    },
  },
}
