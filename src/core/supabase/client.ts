import { createClient, type SupabaseClient } from '@supabase/supabase-js'

import { getSupabaseConfig } from '@/lib/env'
import type { Database } from '@/types/database.types'

let client: SupabaseClient<Database> | null = null

export function getSupabase(): SupabaseClient<Database> | null {
  if (client) return client
  const config = getSupabaseConfig()
  if (!config) return null
  client = createClient<Database>(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  })
  return client
}