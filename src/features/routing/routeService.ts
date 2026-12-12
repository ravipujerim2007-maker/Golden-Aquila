import type { Graph, Hazard, RoadEdge, RouteResult, Shelter } from '../../types'
import { findShortestPath, type RoutingOptions } from './dijkstra.ts'
import { findEligibleShelters } from './shelterSelector.ts'

export interface SafeShelterResult {
  shelter: Shelter
  route: RouteResult
  score: number
}

export function applyHazardsToGraph(
  graph: Graph,
  hazards: Hazard[],
  hazardEdgeIds: Map<string, string[]>,
): Graph {
  const updatedNodes = new Map(graph.nodes)
  const updatedEdges = new Map<string, RoadEdge[]>()

  graph.edges.forEach((edges, nodeId) => {
    updatedEdges.set(
      nodeId,
      edges.map((edge) => {
        const reverseBaseId = edge.id.replace(/-reverse$/, '')
        const shouldBlock = hazards.some((hazard) => {
          if (!hazard.isVerified) return false
          if (hazard.expiresAt &&
              new Date(hazard.expiresAt).getTime() <= Date.now()) return false

          const affectedIds = hazardEdgeIds.get(hazard.id) ?? []
          const matchesEdge =
            affectedIds.includes(edge.id) || affectedIds.includes(reverseBaseId)

          return matchesEdge &&
            (
              hazard.severity === 'critical' ||
              hazard.type === 'blockedBridge' ||
              hazard.type === 'blockedRoad'
            )
        })

        return shouldBlock ? { ...edge, isBlocked: true } : { ...edge }
      }),
    )
  })

  return { nodes: updatedNodes, edges: updatedEdges }
}

export function routeUsesEdges(
  route: RouteResult,
  affectedEdgeIds: string[],
): boolean {
  return route.edgeIds.some((edgeId) =>
    affectedEdgeIds.includes(edgeId) ||
    affectedEdgeIds.includes(edgeId.replace(/-reverse$/, '')),
  )
}

export function findSafeShelter(
  graph: Graph,
  startNodeId: string,
  shelters: Shelter[],
  shelterNodeIds: Map<string, string>,
  hazards: Hazard[] = [],
  options: RoutingOptions = {},
  requiredCapacity = 0,
): SafeShelterResult | null {
  const candidates: SafeShelterResult[] = []

  findEligibleShelters(shelters, requiredCapacity).forEach((shelter) => {
    const shelterNodeId = shelterNodeIds.get(shelter.id)
    if (!shelterNodeId) return

    const route = findShortestPath(graph, startNodeId, shelterNodeId, hazards, options)
    if (!route) return

    const cost = route.totalDistanceMeters + route.totalRiskScore
    candidates.push({
      shelter,
      route: { ...route, destinationShelterId: shelter.id },
      score: cost,
    })
  })

  candidates.sort((left, right) => left.score - right.score)
  return candidates[0] ?? null
}
