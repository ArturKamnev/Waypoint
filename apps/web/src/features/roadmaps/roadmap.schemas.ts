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
    description: z.string().trim().min(10).max(2000),
    learningOutcome: z.string().trim().min(5).max(1000),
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
    nodes: z.array(roadmapNodeOutputSchema).min(8).max(20),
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

export const roadmapIdSchema = z.uuid("Некорректный идентификатор roadmap.")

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

export const editableRoadmapEdgeSchema = z.object({
  sourceNodeId: roadmapIdSchema,
  targetNodeId: roadmapIdSchema,
  type: z.enum(ROADMAP_EDGE_TYPES),
})

export type RoadmapGenerationOutput = z.output<typeof roadmapGenerationOutputSchema>
export type EditableRoadmapNodeInput = z.output<typeof editableRoadmapNodeSchema>
