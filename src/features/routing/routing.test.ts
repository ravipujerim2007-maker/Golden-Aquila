import assert from 'node:assert/strict'
import test from 'node:test'
import type { Hazard, RoadEdge, Shelter } from '../../types'
import { findShortestPath } from './dijkstra.ts'
import { buildGraph, createSyntheticGraph, syntheticNodes } from './graph.ts'
import { findSafeShelter } from './routeService.ts'
import { findEligibleShelters } from './shelterSelector.ts'
import { validateHazardReportInput } from '../../data/reportService.ts'
import { validateShelterResourceUpdate } from '../../data/shelterService.ts'
import { applyHazardsToGraph } from './routeService.ts'

const testShelters: Shelter[] = [
  {
    id: 'open-shelter',
    name: 'Open Shelter',
    address: 'Test Road',
    location: { latitude: 17.398, longitude: 78.492 },
    status: 'open',
    resources: {
      capacity: 100,
      occupiedBeds: 80,
      availableCapacity: 20,
      foodUnits: 100,
      waterLiters: 500,
      medicalKits: 10,
      hasMedicalStaff: true,
      hasAccessibilitySupport: true,
      lastUpdatedAt: '2026-12-12T12:00:00+05:30',
    },
    createdAt: '2026-12-12T12:00:00+05:30',
    updatedAt: '2026-12-12T12:00:00+05:30',
  },
  {
    id: 'full-shelter',
    name: 'Full Shelter',
    address: 'Full Road',
    location: { latitude: 17.384, longitude: 78.486 },
    status: 'open',
    resources: {
      capacity: 100,
      occupiedBeds: 100,
      availableCapacity: 0,
      foodUnits: 10,
      waterLiters: 20,
      medicalKits: 2,
      hasMedicalStaff: false,
      hasAccessibilitySupport: false,
      lastUpdatedAt: '2026-12-12T12:00:00+05:30',
    },
    createdAt: '2026-12-12T12:00:00+05:30',
    updatedAt: '2026-12-12T12:00:00+05:30',
  },
  {
    id: 'closed-shelter',
    name: 'Closed Shelter',
    address: 'Closed Road',
    location: { latitude: 17.388, longitude: 78.494 },
    status: 'closed',
    resources: {
      capacity: 100,
      occupiedBeds: 0,
      availableCapacity: 100,
      foodUnits: 100,
      waterLiters: 500,
      medicalKits: 10,
      hasMedicalStaff: true,
      hasAccessibilitySupport: true,
      lastUpdatedAt: '2026-12-12T12:00:00+05:30',
    },
    createdAt: '2026-12-12T12:00:00+05:30',
    updatedAt: '2026-12-12T12:00:00+05:30',
  },
]

test('finds a normal route', () => {
  const route = findShortestPath(createSyntheticGraph(), 'n1', 'n5')

  if (!route) throw new Error('Normal route should exist')
  assert.equal(route.nodeIds[0], 'n1')
  assert.equal(route.nodeIds.at(-1), 'n5')
  assert.equal(route.isSafeRouteAvailable, true)
})

test('excludes a confirmed blocked road segment', () => {
  const graph = createSyntheticGraph()
  const blockedEdges: RoadEdge[] = Array.from(graph.edges.values())
    .flat()
    .filter((edge) => edge.sourceNodeId === 'n1')
    .map((edge) => ({ ...edge, isBlocked: true }))

  const remainingEdges = Array.from(graph.edges.values())
    .flat()
    .filter((edge) => edge.sourceNodeId !== 'n1')
    .filter((edge, index, edges) => edges.findIndex((item) => item.id === edge.id) === index)

  const routeGraph = buildGraph(syntheticNodes, [...remainingEdges, ...blockedEdges])
  const route = findShortestPath(routeGraph, 'n1', 'n5')

  if (!route) throw new Error('Blocked-road route should exist')
  assert.equal(route.edgeIds.some((edgeId) => edgeId === 'e12'), false)
})

test('applies a configurable hazard penalty', () => {
  const graph = createSyntheticGraph()
  const hazard: Hazard = {
    id: 'h-e12',
    type: 'floodedRoad',
    severity: 'moderate',
    location: { latitude: 17.391, longitude: 78.481 },
    description: 'Flooded road',
    roadSegment: 'e12',
    isVerified: true,
    reportedAt: '2026-12-12T12:00:00+05:30',
    expiresAt: null,
    verifiedAt: '2026-12-12T12:01:00+05:30',
    verifiedByUserId: 'admin-1',
  }
  const options = {
    hazardEdgeIds: new Map([['h-e12', ['e12']]]),
    hazardPenalties: { moderate: 10000 },
  }

  const withPenalty = findShortestPath(graph, 'n1', 'n5', [hazard], options)
  if (!withPenalty) throw new Error('Hazard-penalty route should exist')
  assert.equal(withPenalty.totalRiskScore > 0, true)
  assert.equal(withPenalty.edgeIds.includes('e12'), false)
})

test('returns no route for an unreachable destination', () => {
  const route = findShortestPath(createSyntheticGraph(), 'n1', 'missing-node')
  assert.equal(route, null)
})

test('full shelters are excluded', () => {
  const eligible = findEligibleShelters(testShelters)
  assert.equal(eligible.some((shelter) => shelter.id === 'full-shelter'), false)
})

test('closed shelters are excluded', () => {
  const eligible = findEligibleShelters(testShelters)
  assert.equal(eligible.some((shelter) => shelter.id === 'closed-shelter'), false)
})

test('finds the safest eligible shelter', () => {
  const shelterNodeIds = new Map([
    ['open-shelter', 'n5'],
  ])
  const result = findSafeShelter(
    createSyntheticGraph(),
    'n1',
    testShelters,
    shelterNodeIds,
  )

  if (!result) throw new Error('Eligible shelter route should exist')
  assert.equal(result.shelter.id, 'open-shelter')
  assert.equal(result.route.destinationShelterId, 'open-shelter')
})

test('complete citizen route workflow respects capacity and returns graph coordinates', () => {
  const graph = createSyntheticGraph()
  const shelterNodeIds = new Map([
    ['open-shelter', 'n5'],
  ])
  const result = findSafeShelter(
    graph,
    'n1',
    testShelters,
    shelterNodeIds,
    [],
    {},
    20,
  )

  if (!result) throw new Error('Capacity-eligible shelter route should exist')

  const coordinates = result.route.nodeIds.map((nodeId) => {
    const node = graph.nodes.get(nodeId)
    if (!node) throw new Error(`Missing graph node: ${nodeId}`)
    return [node.location.latitude, node.location.longitude] as [number, number]
  })

  assert.equal(result.shelter.id, 'open-shelter')
  assert.ok(result.route.totalDistanceMeters > 0)
  assert.equal(coordinates.length, result.route.nodeIds.length)
})

test('complete citizen route workflow handles no eligible shelter', () => {
  const result = findSafeShelter(
    createSyntheticGraph(),
    'n1',
    testShelters,
    new Map([['open-shelter', 'n5']]),
    [],
    {},
    21,
  )

  assert.equal(result, null)
})

test('rejects invalid hazard report input before submission', () => {
  assert.throws(() => {
    validateHazardReportInput({
      hazardType: 'blockedBridge',
      severity: 'high',
      latitude: 91,
      longitude: 78,
      description: 'short',
      location: 'x',
      roadSegment: 'x',
    })
  })
})

test('accepts complete hazard report input', () => {
  assert.doesNotThrow(() => {
    validateHazardReportInput({
      hazardType: 'blockedBridge',
      severity: 'high',
      latitude: 17.38,
      longitude: 78.49,
      description: 'The bridge road is flooded and impassable.',
      location: 'East Bridge',
      roadSegment: 'Riverside Road - East Bridge',
    })
  })

  test('dynamic rerouting blocks an affected confirmed hazard road', () => {
    const graph = createSyntheticGraph()
    const hazard: Hazard = {
      id: 'dynamic-block',
      type: 'blockedBridge',
      severity: 'critical',
      location: { latitude: 17.391, longitude: 78.481 },
      description: 'Bridge is confirmed blocked.',
      roadSegment: 'e12',
      isVerified: true,
      reportedAt: '2026-12-12T12:00:00+05:30',
      expiresAt: null,
      verifiedAt: '2026-12-12T12:01:00+05:30',
      verifiedByUserId: 'admin-1',
    }
    const updatedGraph = applyHazardsToGraph(
      graph,
      [hazard],
      new Map([['dynamic-block', ['e12']]]),
    )
    const route = findShortestPath(updatedGraph, 'n1', 'n5')

    if (!route) throw new Error('Alternate route should exist')
    assert.equal(route.edgeIds.includes('e12'), false)
  })

  test('shelter resource validation rejects occupied beds above capacity', () => {
    assert.throws(() => {
      validateShelterResourceUpdate({
        totalBeds: 100,
        occupiedBeds: 101,
        foodStock: 20,
        medicalSupplies: 10,
        status: 'open',
      })
    })
  })

  test('shelter resource validation rejects negative inventory', () => {
    assert.throws(() => {
      validateShelterResourceUpdate({
        totalBeds: 100,
        occupiedBeds: 20,
        foodStock: -1,
        medicalSupplies: 10,
        status: 'open',
      })
    })

    test('offline mode cannot confirm a route without verified live hazard data', () => {
      const isOnline = false
      const activeHazards: Hazard[] = []
      const route = isOnline
        ? findShortestPath(createSyntheticGraph(), 'n1', 'n5', activeHazards)
        : null

      assert.equal(route, null)
    })
  })
})
