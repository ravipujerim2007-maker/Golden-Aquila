import type { Graph, RoadEdge, RoadNode } from '../../types'

export function buildGraph(nodes: RoadNode[] = [], edges: RoadEdge[] = []): Graph {
  const graph: Graph = {
    nodes: new Map(nodes.map((node) => [node.id, node])),
    edges: new Map(),
  }

  nodes.forEach((node) => graph.edges.set(node.id, []))

  edges.forEach((edge) => {
    if (!graph.nodes.has(edge.sourceNodeId) || !graph.nodes.has(edge.targetNodeId)) {
      return
    }

    graph.edges.get(edge.sourceNodeId)?.push(edge)

    if (edge.isBidirectional) {
      graph.edges.get(edge.targetNodeId)?.push({
        ...edge,
        id: `${edge.id}-reverse`,
        sourceNodeId: edge.targetNodeId,
        targetNodeId: edge.sourceNodeId,
      })
    }
  })

  return graph
}

export const syntheticNodes: RoadNode[] = [
  { id: 'n1', location: { latitude: 17.390, longitude: 78.480 }, isSafe: true, isTraversable: true },
  { id: 'n2', location: { latitude: 17.392, longitude: 78.483 }, isSafe: true, isTraversable: true },
  { id: 'n3', location: { latitude: 17.394, longitude: 78.486 }, isSafe: true, isTraversable: true },
  { id: 'n4', location: { latitude: 17.396, longitude: 78.489 }, isSafe: true, isTraversable: true },
  { id: 'n5', location: { latitude: 17.398, longitude: 78.492 }, isSafe: true, isTraversable: true },
  { id: 'n6', location: { latitude: 17.386, longitude: 78.483 }, isSafe: true, isTraversable: true },
  { id: 'n7', location: { latitude: 17.388, longitude: 78.487 }, isSafe: true, isTraversable: true },
  { id: 'n8', location: { latitude: 17.390, longitude: 78.490 }, isSafe: true, isTraversable: true },
  { id: 'n9', location: { latitude: 17.392, longitude: 78.493 }, isSafe: true, isTraversable: true },
  { id: 'n10', location: { latitude: 17.384, longitude: 78.486 }, isSafe: false, isTraversable: true },
  { id: 'n11', location: { latitude: 17.386, longitude: 78.490 }, isSafe: true, isTraversable: true },
  { id: 'n12', location: { latitude: 17.388, longitude: 78.494 }, isSafe: true, isTraversable: true },
]

export const syntheticEdges: RoadEdge[] = [
  { id: 'e12', sourceNodeId: 'n1', targetNodeId: 'n2', distanceMeters: 400, riskWeight: 20, isBidirectional: true, isBlocked: false },
  { id: 'e23', sourceNodeId: 'n2', targetNodeId: 'n3', distanceMeters: 400, riskWeight: 20, isBidirectional: true, isBlocked: false },
  { id: 'e34', sourceNodeId: 'n3', targetNodeId: 'n4', distanceMeters: 400, riskWeight: 20, isBidirectional: true, isBlocked: false },
  { id: 'e45', sourceNodeId: 'n4', targetNodeId: 'n5', distanceMeters: 400, riskWeight: 20, isBidirectional: true, isBlocked: false },
  { id: 'e16', sourceNodeId: 'n1', targetNodeId: 'n6', distanceMeters: 500, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e67', sourceNodeId: 'n6', targetNodeId: 'n7', distanceMeters: 450, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e78', sourceNodeId: 'n7', targetNodeId: 'n8', distanceMeters: 450, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e89', sourceNodeId: 'n8', targetNodeId: 'n9', distanceMeters: 450, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e27', sourceNodeId: 'n2', targetNodeId: 'n7', distanceMeters: 650, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e38', sourceNodeId: 'n3', targetNodeId: 'n8', distanceMeters: 650, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e49', sourceNodeId: 'n4', targetNodeId: 'n9', distanceMeters: 650, riskWeight: 30, isBidirectional: true, isBlocked: false },
  { id: 'e610', sourceNodeId: 'n6', targetNodeId: 'n10', distanceMeters: 350, riskWeight: 20, isBidirectional: true, isBlocked: false },
  { id: 'e1011', sourceNodeId: 'n10', targetNodeId: 'n11', distanceMeters: 500, riskWeight: 20, isBidirectional: true, isBlocked: false },
  { id: 'e811', sourceNodeId: 'n8', targetNodeId: 'n11', distanceMeters: 420, riskWeight: 25, isBidirectional: true, isBlocked: false },
  { id: 'e912', sourceNodeId: 'n9', targetNodeId: 'n12', distanceMeters: 420, riskWeight: 25, isBidirectional: true, isBlocked: false },
  { id: 'e1112', sourceNodeId: 'n11', targetNodeId: 'n12', distanceMeters: 500, riskWeight: 25, isBidirectional: true, isBlocked: false },
]

export function createSyntheticGraph(): Graph {
  return buildGraph(syntheticNodes, syntheticEdges)
}
