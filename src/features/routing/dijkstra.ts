import type {
  Graph,
  Hazard,
  HazardSeverity,
  RoadEdge,
  RouteResult,
} from '../../types'

export interface RoutingOptions {
  hazardPenalties?: Partial<Record<HazardSeverity, number>>
  hazardEdgeIds?: Map<string, string[]>
  averageMetersPerSecond?: number
}

export const defaultHazardPenalties: Record<HazardSeverity, number> = {
  low: 150,
  moderate: 500,
  high: 1200,
  critical: 3000,
}

function isConfirmedHazard(hazard: Hazard): boolean {
  if (!hazard.isVerified) return false
  return hazard.expiresAt === null || new Date(hazard.expiresAt).getTime() > Date.now()
}

function edgePenalty(
  edge: RoadEdge,
  hazards: Hazard[],
  penalties: Record<HazardSeverity, number>,
  hazardEdgeIds: Map<string, string[]>,
): number {
  return hazards.reduce((total, hazard) => {
    if (!isConfirmedHazard(hazard)) return total

    const explicitlyAffected = hazardEdgeIds.get(hazard.id)?.includes(edge.id)
    const reverseAffected = hazardEdgeIds
      .get(hazard.id)
      ?.includes(edge.id.replace(/-reverse$/, ''))

    return total + (explicitlyAffected || reverseAffected ? penalties[hazard.severity] : 0)
  }, 0)
}

export function findShortestPath(
  graph: Graph,
  startNodeId: string,
  destinationNodeId: string,
  hazards: Hazard[] = [],
  options: RoutingOptions = {},
): RouteResult | null {
  if (!graph.nodes.has(startNodeId) || !graph.nodes.has(destinationNodeId)) return null
  if (startNodeId === destinationNodeId) {
    return {
      nodeIds: [startNodeId],
      edgeIds: [],
      totalDistanceMeters: 0,
      totalRiskScore: 0,
      estimatedDurationSeconds: 0,
      destinationShelterId: null,
      isSafeRouteAvailable: true,
    }
  }

  const penalties: Record<HazardSeverity, number> = {
    ...defaultHazardPenalties,
    ...options.hazardPenalties,
  }
  const hazardEdgeIds = options.hazardEdgeIds ?? new Map<string, string[]>()
  const speed = options.averageMetersPerSecond ?? 1.4

  const distances = new Map<string, number>()
  const previousNodes = new Map<string, string>()
  const previousEdges = new Map<string, RoadEdge>()
  const unsettled = new Set<string>()

  graph.nodes.forEach((node) => {
    if (node.isTraversable) {
      distances.set(node.id, Number.POSITIVE_INFINITY)
      unsettled.add(node.id)
    }
  })
  distances.set(startNodeId, 0)

  while (unsettled.size > 0) {
    let currentId: string | null = null
    let currentDistance = Number.POSITIVE_INFINITY

    unsettled.forEach((nodeId) => {
      const distance = distances.get(nodeId) ?? Number.POSITIVE_INFINITY
      if (distance < currentDistance) {
        currentDistance = distance
        currentId = nodeId
      }
    })

    if (currentId === null || currentDistance === Number.POSITIVE_INFINITY) break
    unsettled.delete(currentId)
    if (currentId === destinationNodeId) break

    const outgoingEdges = graph.edges.get(currentId) ?? []
    outgoingEdges.forEach((edge) => {
      if (edge.isBlocked) return
      const targetNode = graph.nodes.get(edge.targetNodeId)
      if (!targetNode?.isTraversable) return
      if (!unsettled.has(edge.targetNodeId)) return

      const penalty = edgePenalty(edge, hazards, penalties, hazardEdgeIds)
      const candidate = currentDistance + edge.distanceMeters + edge.riskWeight + penalty

      if (candidate < (distances.get(edge.targetNodeId) ?? Number.POSITIVE_INFINITY)) {
        distances.set(edge.targetNodeId, candidate)
        previousNodes.set(edge.targetNodeId, currentId as string)
        previousEdges.set(edge.targetNodeId, edge)
      }
    })
  }

  if (!distances.has(destinationNodeId) ||
      distances.get(destinationNodeId) === Number.POSITIVE_INFINITY) {
    return null
  }

  const nodeIds: string[] = [destinationNodeId]
  const edgeIds: string[] = []
  let cursor = destinationNodeId

  while (cursor !== startNodeId) {
    const previousNode = previousNodes.get(cursor)
    const previousEdge = previousEdges.get(cursor)
    if (!previousNode || !previousEdge) return null
    edgeIds.unshift(previousEdge.id)
    nodeIds.unshift(previousNode)
    cursor = previousNode
  }

  let totalDistanceMeters = 0
  let totalRiskScore = 0
  edgeIds.forEach((edgeId) => {
    for (const edges of graph.edges.values()) {
      const edge = edges.find((candidate) => candidate.id === edgeId)
      if (edge) {
        totalDistanceMeters += edge.distanceMeters
        totalRiskScore += edge.riskWeight + edgePenalty(edge, hazards, penalties, hazardEdgeIds)
        break
      }
    }
  })

  return {
    nodeIds,
    edgeIds,
    totalDistanceMeters,
    totalRiskScore,
    estimatedDurationSeconds: Math.ceil(totalDistanceMeters / speed),
    destinationShelterId: null,
    isSafeRouteAvailable: true,
  }
}
