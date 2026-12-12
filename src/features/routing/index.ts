export { buildGraph, createSyntheticGraph, syntheticEdges, syntheticNodes } from './graph'
export { defaultHazardPenalties, findShortestPath } from './dijkstra'
export type { RoutingOptions } from './dijkstra'
export {
  applyHazardsToGraph,
  findSafeShelter,
  routeUsesEdges,
} from './routeService'
export type { SafeShelterResult } from './routeService'
export { findEligibleShelters } from './shelterSelector'
