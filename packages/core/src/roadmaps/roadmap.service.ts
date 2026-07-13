import type { RoadmapGraph } from "./roadmap.types"

export interface RoadmapGraphValidation {
  valid: boolean
  issues: string[]
}

/** Validates a compact topic graph without creating learning content. */
export function validateRoadmapGraph(
  graph: RoadmapGraph,
  options: { minNodes?: number; maxNodes?: number } = {},
): RoadmapGraphValidation {
  const minNodes = options.minNodes ?? 8
  const maxNodes = options.maxNodes ?? 20
  const issues: string[] = []
  if (graph.nodes.length < minNodes || graph.nodes.length > maxNodes) {
    issues.push(`A roadmap must contain ${minNodes}-${maxNodes} nodes.`)
  }

  const nodeIds = new Set<string>()
  const titles = new Set<string>()
  const orderIndexes = new Set<number>()
  for (const node of graph.nodes) {
    if (nodeIds.has(node.id)) issues.push("Roadmap contains duplicate node identifiers.")
    nodeIds.add(node.id)
    const title = node.title.trim().toLocaleLowerCase()
    if (titles.has(title)) issues.push("Roadmap contains duplicate node titles.")
    titles.add(title)
    if (orderIndexes.has(node.orderIndex))
      issues.push("Roadmap contains duplicate node order indexes.")
    orderIndexes.add(node.orderIndex)
  }

  const edgeKeys = new Set<string>()
  for (const edge of graph.edges) {
    if (!nodeIds.has(edge.sourceId) || !nodeIds.has(edge.targetId)) {
      issues.push("Roadmap contains an edge that references a missing node.")
    }
    if (edge.sourceId === edge.targetId)
      issues.push("Roadmap cannot contain self-referencing edges.")
    const edgeKey = `${edge.sourceId}:${edge.targetId}:${edge.type}`
    if (edgeKeys.has(edgeKey)) issues.push("Roadmap contains duplicate edges.")
    edgeKeys.add(edgeKey)
  }

  const requiredAdjacency = new Map<string, string[]>()
  for (const nodeId of nodeIds) requiredAdjacency.set(nodeId, [])
  for (const edge of graph.edges) {
    if (edge.type === "required" && nodeIds.has(edge.sourceId) && nodeIds.has(edge.targetId)) {
      requiredAdjacency.get(edge.sourceId)?.push(edge.targetId)
    }
  }
  const visiting = new Set<string>()
  const visited = new Set<string>()
  const visit = (nodeId: string): boolean => {
    if (visiting.has(nodeId)) return true
    if (visited.has(nodeId)) return false
    visiting.add(nodeId)
    const hasCycle = (requiredAdjacency.get(nodeId) ?? []).some(visit)
    visiting.delete(nodeId)
    visited.add(nodeId)
    return hasCycle
  }
  if ([...nodeIds].some(visit)) issues.push("Required roadmap dependencies cannot form a cycle.")

  return { valid: issues.length === 0, issues: [...new Set(issues)] }
}

export function getInitiallyAvailableNodeIds(graph: RoadmapGraph) {
  const requiredTargets = new Set(
    graph.edges.filter((edge) => edge.type === "required").map((edge) => edge.targetId),
  )
  return graph.nodes.filter((node) => !requiredTargets.has(node.id)).map((node) => node.id)
}
