// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxtjs/supabase',
    '@pinia/nuxt',
  ],

  devtools: { 
    enabled: true,
    timeline: { enabled: true }
  },

  css: ['~/assets/css/main.css'],

  // The Xerox theme is a single light "paper" aesthetic — lock color mode so it
  // always renders (no half-themed dark fallback for a dark-OS visitor).
  colorMode: { preference: 'light', fallback: 'light' },

  compatibilityDate: '2025-01-15',

  runtimeConfig: {
    nvidiaNimApiKey: process.env.NVIDIA_NIM_API_KEY || '',
    nvidiaNimBase: process.env.NVIDIA_NIM_BASE || 'https://integrate.api.nvidia.com/v1',
    nvidiaNimModel: process.env.NVIDIA_NIM_MODEL || 'moonshotai/kimi-k2.6',
    // Supabase — the live card store today (server-only service-role key, RLS bypass).
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    // SurrealDB — same code for Surreal Cloud and self-hosted; only these values differ.
    surrealUrl: process.env.SURREAL_URL || '',
    surrealNs: process.env.SURREAL_NS || 'mymind',
    surrealDb: process.env.SURREAL_DB || 'mymind',
    surrealToken: process.env.SURREAL_TOKEN || '',
    surrealUser: process.env.SURREAL_USER || '',
    surrealPass: process.env.SURREAL_PASS || '',
    public: {
      supabaseUrl: process.env.SUPABASE_URL || '',
      supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    },
  },

  supabase: {
    url: process.env.SUPABASE_URL,
    key: process.env.SUPABASE_ANON_KEY,
    redirectOptions: {
      login: '/login',
      callback: '/confirm',
      // Guest/demo mode: core browsing routes are viewable without auth.
      // Server endpoints scope to 'demo-user'. Tighten when real auth is wired.
      exclude: ['/', '/graph', '/spaces', '/spaces/*', '/serendipity', '/archive', '/trash', '/settings', '/login', '/signup', '/confirm'],
    },
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs',
      },
    },
  },
})
