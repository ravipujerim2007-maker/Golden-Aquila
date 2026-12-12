import type { Graph, RoadEdge, RoadNode } from '../types'
import { buildGraph } from '../features/routing/graph'
import { supabase } from '../lib/supabase'
import type { RoadNodeRow, RoadRow } from './databaseTypes'

export async function fetchRoadNetwork(): Promise<Graph> {
  if (!supabase) throw new Error('Supabase is not configured')

  const [nodesResult, roadsResult] = await Promise.all([
    supabase.from('road_nodes').select('*'),
    supabase.from('roads').select('*'),
  ])

  if (nodesResult.error) throw nodesResult.error
  if (roadsResult.error) throw roadsResult.error

  const nodes: RoadNode[] = (nodesResult.data as RoadNodeRow[]).map((row) => ({
    id: row.id,
    location: { latitude: row.latitude, longitude: row.longitude },
    isSafe: row.is_safe,
    isTraversable: row.is_traversable,
  }))

  const edges: RoadEdge[] = (roadsResult.data as RoadRow[]).map((row) => ({
    id: row.id,
    sourceNodeId: row.source_node_id,
    targetNodeId: row.target_node_id,
    distanceMeters: row.distance_meters,
    riskWeight: row.risk_weight,
    isBidirectional: row.is_bidirectional,
    isBlocked: row.is_blocked,
  }))

  return buildGraph(nodes, edges)
}
