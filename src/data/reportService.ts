import type { HazardReportStatus, HazardType, HazardSeverity } from '../types'
import { supabase } from '../lib/supabase.ts'
import { z } from 'zod'
import type { HazardRow } from './databaseTypes'

export interface CreateHazardReportInput {
  hazardType: HazardType
  severity: HazardSeverity
  latitude: number
  longitude: number
  description: string
  location: string
  roadSegment: string
  evidenceImageUrls?: string[]
}

export interface PendingReportRow {
  id: string
  reported_by: string | null
  hazard_id: string | null
  status: HazardReportStatus
  location: string | null
  road_segment: string | null
  evidence_image_urls: string[]
  review_note: string | null
  reviewed_by: string | null
  created_at: string
  updated_at: string
  hazards: HazardRow | HazardRow[] | null
}

const reportInputSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  description: z.string().trim().min(10).max(1000),
  location: z.string().trim().min(3).max(200),
  roadSegment: z.string().trim().min(3).max(200),
})

export function validateHazardReportInput(
  input: CreateHazardReportInput,
): void {
  reportInputSchema.parse({
    latitude: input.latitude,
    longitude: input.longitude,
    description: input.description,
    location: input.location,
    roadSegment: input.roadSegment,
  })
}

export async function createHazardReport(input: CreateHazardReportInput): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')
  validateHazardReportInput(input)

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sign in is required to submit a hazard report')

  const { data: hazard, error: hazardError } = await supabase
    .from('hazards')
    .insert({
      type: input.hazardType,
      severity: input.severity,
      latitude: input.latitude,
      longitude: input.longitude,
      description: input.description,
      road_segment: input.roadSegment,
      is_verified: false,
    })
    .select('id')
    .single()

  if (hazardError) throw hazardError

  const { error: reportError } = await supabase
    .from('reports')
    .insert({
      reported_by: user.id,
      hazard_id: hazard.id,
      status: 'pending',
      location: input.location,
      road_segment: input.roadSegment,
      evidence_image_urls: input.evidenceImageUrls ?? [],
    })

  if (reportError) throw reportError
}

export async function fetchPendingReports(): Promise<PendingReportRow[]> {
  if (!supabase) throw new Error('Supabase is not configured')

  const { data, error } = await supabase
    .from('reports')
    .select('*, hazards(*)')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as PendingReportRow[]
}

export async function approveHazardReport(
  reportId: string,
  reviewNote?: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')

  const { error } = await supabase.rpc('approve_hazard_report', {
    report_id: reportId,
    review_note: reviewNote?.trim() || null,
  })

  if (error) throw error
}

export async function rejectHazardReport(
  reportId: string,
  reviewNote: string,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured')

  if (reviewNote.trim().length < 3) {
    throw new Error('A rejection reason of at least 3 characters is required')
  }

  const { error } = await supabase.rpc('reject_hazard_report', {
    report_id: reportId,
    review_note: reviewNote.trim(),
  })

  if (error) throw error
}
