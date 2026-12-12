import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const environment = import.meta.env as
  | { VITE_SUPABASE_URL?: string; VITE_SUPABASE_ANON_KEY?: string }
  | undefined
const supabaseUrl = environment?.VITE_SUPABASE_URL
const supabaseAnonKey = environment?.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured =
  typeof supabaseUrl === 'string' &&
  supabaseUrl.length > 0 &&
  typeof supabaseAnonKey === 'string' &&
  supabaseAnonKey.length > 0

export const supabase: SupabaseClient | null =
  typeof supabaseUrl === 'string' &&
  supabaseUrl.length > 0 &&
  typeof supabaseAnonKey === 'string' &&
  supabaseAnonKey.length > 0
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null
