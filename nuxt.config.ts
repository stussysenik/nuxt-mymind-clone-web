// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/ui',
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
    public: {
      // The shared mymind-api base. This shell holds zero DB credentials — every
      // read/write goes through the typed Eden client (see app/lib/api.ts), authed
      // by the caller's Surreal JWT cookie. Override per environment.
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://localhost:3001',
    },
  },
})
