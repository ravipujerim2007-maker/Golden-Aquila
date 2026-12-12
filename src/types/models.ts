export type UserRole = 'citizen' | 'admin'

export type Coordinate = {
  latitude: number
  longitude: number
}

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface ShelterResources {
  capacity: number
  occupiedBeds: number
  availableCapacity: number
  foodUnits: number
  waterLiters: number
  medicalKits: number
  hasMedicalStaff: boolean
  hasAccessibilitySupport: boolean
  lastUpdatedAt: string
}

export type ShelterStatus = 'open' | 'full' | 'closed'

export interface Shelter {
  id: string
  name: string
  address: string
  location: Coordinate
  status: ShelterStatus
  resources: ShelterResources
  createdAt: string
  updatedAt: string
}

export type HazardSeverity = 'low' | 'moderate' | 'high' | 'critical'

export type HazardType =
  | 'waterlogging'
  | 'blockedBridge'
  | 'downedPowerLines'
  | 'floodedRoad'
  | 'landslide'
  | 'blockedRoad'
  | 'fallenTree'
  | 'other'

export interface Hazard {
  id: string
  type: HazardType
  severity: HazardSeverity
  location: Coordinate
  description: string
  roadSegment: string | null
  isVerified: boolean
  reportedAt: string
  expiresAt: string | null
  verifiedAt: string | null
  verifiedByUserId: string | null
}

export type HazardReportStatus =
  | 'pending'
  | 'verified'
  | 'rejected'
  | 'resolved'

export interface HazardReport {
  id: string
  reportedByUserId: string
  hazard: Hazard
  status: HazardReportStatus
  evidenceImageUrls: string[]
  createdAt: string
  updatedAt: string
  reviewedByUserId: string | null
  reviewNote: string | null
}

export interface RoadNode {
  id: string
  location: Coordinate
  isSafe: boolean
  isTraversable: boolean
}

export interface RoadEdge {
  id: string
  sourceNodeId: string
  targetNodeId: string
  distanceMeters: number
  riskWeight: number
  isBidirectional: boolean
  isBlocked: boolean
}

export interface Graph {
  nodes: Map<string, RoadNode>
  edges: Map<string, RoadEdge[]>
}

export interface RouteResult {
  nodeIds: string[]
  edgeIds: string[]
  totalDistanceMeters: number
  totalRiskScore: number
  estimatedDurationSeconds: number
  destinationShelterId: string | null
  isSafeRouteAvailable: boolean
}
