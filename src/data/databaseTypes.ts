export interface ShelterRow {
  id: string
  name: string
  address: string
  latitude: number
  longitude: number
  status: 'open' | 'full' | 'closed'
  created_at: string
  updated_at: string
  shelter_resources: ShelterResourceRow | ShelterResourceRow[] | null
}

export interface ShelterResourceRow {
  shelter_id: string
  capacity: number
  occupied_beds: number
  available_capacity: number
  food_units: number
  water_liters: number
  medical_kits: number
  has_medical_staff: boolean
  has_accessibility_support: boolean
  last_updated_at: string
}

export interface HazardRow {
  id: string
  type:
    | 'waterlogging'
    | 'blockedBridge'
    | 'downedPowerLines'
    | 'floodedRoad'
    | 'landslide'
    | 'blockedRoad'
    | 'fallenTree'
    | 'other'
  severity: 'low' | 'moderate' | 'high' | 'critical'
  latitude: number
  longitude: number
  road_segment: string | null
  description: string
  is_verified: boolean
  expires_at: string | null
  verified_by: string | null
  verified_at: string | null
  reported_at: string
}

export interface RoadNodeRow {
  id: string
  latitude: number
  longitude: number
  is_safe: boolean
  is_traversable: boolean
}

export interface RoadRow {
  id: string
  source_node_id: string
  target_node_id: string
  distance_meters: number
  risk_weight: number
  is_bidirectional: boolean
  is_blocked: boolean
}
