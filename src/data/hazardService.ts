import type { Hazard } from '../types'
import { supabase } from '../lib/supabase.ts'
import type { HazardRow } from './databaseTypes'
import type { RealtimeChannel } from '@supabase/supabase-js'

export async function fetchActiveHazards(): Promise<Hazard[]> {
  if (!supabase) throw new Error('Supabase is not configured')

  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('hazards')
    .select('*')
    .eq('is_verified', true)
    .or(`expires_at.is.null,expires_at.gt.${now}`)

  if (error) throw error

  return (data as HazardRow[]).map((row) => ({
    id: row.id,
    type: row.type,
    severity: row.severity,
    location: { latitude: row.latitude, longitude: row.longitude },
    description: row.description,
    roadSegment: row.road_segment,
    isVerified: row.is_verified,
    reportedAt: row.reported_at,
    expiresAt: row.expires_at,
    verifiedAt: row.verified_at,
    verifiedByUserId: row.verified_by,
  }))
}

export function subscribeToActiveHazards(
  onChange: (hazards: Hazard[]) => void,
): RealtimeChannel | null {
  if (!supabase) return null

  return supabase
    .channel('active-hazards')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'hazards' },
      () => {
        void fetchActiveHazards()
          .then(onChange)
          .catch((error: unknown) => console.warn('Unable to refresh hazards.', error))
      },
    )
    .subscribe()
}
