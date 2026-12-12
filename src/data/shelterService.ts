import type { Shelter } from '../types'
import { supabase } from '../lib/supabase.ts'
import type { ShelterResourceRow, ShelterRow } from './databaseTypes'
import { z } from 'zod'
import type { RealtimeChannel } from '@supabase/supabase-js'

export async function fetchShelters(): Promise<Shelter[]> {
  if (!supabase) throw new Error('Supabase is not configured')

  const { data, error } = await supabase
    .from('shelters')
    .select('*, shelter_resources(*)')
    .order('name')

  if (error) throw error

  return (data as ShelterRow[]).map((row) => {
    const resource = Array.isArray(row.shelter_resources)
      ? row.shelter_resources[0]
      : row.shelter_resources
    const fallbackResource: ShelterResourceRow = {
      shelter_id: row.id,
      capacity: 0,
      occupied_beds: 0,
      available_capacity: 0,
      food_units: 0,
      water_liters: 0,
      medical_kits: 0,
      has_medical_staff: false,
      has_accessibility_support: false,
      last_updated_at: row.updated_at,
    }
    const resources = resource ?? fallbackResource

    return {
      id: row.id,
      name: row.name,
      address: row.address,
      location: { latitude: row.latitude, longitude: row.longitude },
      status: row.status,
      resources: {
        capacity: resources.capacity,
        occupiedBeds: resources.occupied_beds ?? 0,
        availableCapacity: resources.available_capacity,
        foodUnits: resources.food_units,
        waterLiters: resources.water_liters,
        medicalKits: resources.medical_kits,
        hasMedicalStaff: resources.has_medical_staff,
        hasAccessibilitySupport: resources.has_accessibility_support,
        lastUpdatedAt: resources.last_updated_at,
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }
  })
}

export async function updateShelterResources(
  shelterId: string,
  update: Partial<ShelterResourceRow>,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')

  const { error } = await supabase
    .from('shelter_resources')
    .update({
      ...update,
      shelter_id: shelterId,
      last_updated_at: new Date().toISOString(),
    })
    .eq('shelter_id', shelterId)

  if (error) throw error
}

export interface ShelterResourceUpdate {
  totalBeds: number
  occupiedBeds: number
  foodStock: number
  medicalSupplies: number
  status: 'open' | 'full' | 'closed'
}

const shelterResourceUpdateSchema = z.object({
  totalBeds: z.number().int().min(0),
  occupiedBeds: z.number().int().min(0),
  foodStock: z.number().int().min(0),
  medicalSupplies: z.number().int().min(0),
})

export function validateShelterResourceUpdate(
  update: ShelterResourceUpdate,
): void {
  shelterResourceUpdateSchema.parse(update)
  if (update.occupiedBeds > update.totalBeds) {
    throw new Error('Occupied beds cannot exceed total beds.')
  }
}

export async function updateShelterManagement(
  shelterId: string,
  update: ShelterResourceUpdate,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')
  validateShelterResourceUpdate(update)

  const { error } = await supabase.rpc('update_shelter_management', {
    shelter_id: shelterId,
    total_beds: update.totalBeds,
    occupied_beds: update.occupiedBeds,
    food_units: update.foodStock,
    medical_supplies: update.medicalSupplies,
    shelter_status: update.status,
  })

  if (error) throw error
}

export function subscribeToShelters(
  onChange: () => void,
): RealtimeChannel | null {
  if (!supabase) return null

  return supabase
    .channel('shelter-management')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'shelters' },
      onChange,
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'shelter_resources' },
      onChange,
    )
    .subscribe()
}
