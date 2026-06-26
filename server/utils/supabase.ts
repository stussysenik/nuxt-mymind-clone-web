import { createClient } from '@supabase/supabase-js'

let _client: ReturnType<typeof createClient> | null = null

export function getSupabaseAdmin() {
  if (_client) return _client
  const config = useRuntimeConfig()
  const url = process.env.SUPABASE_URL || config.public.supabaseUrl
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || config.public.supabaseAnonKey
  _client = createClient(url, key)
  return _client
}
