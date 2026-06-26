// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@nuxtjs/supabase',
    '@pinia/nuxt',
  ],

  devtools: { enabled: true },

  css: ['~/assets/css/main.css'],

  compatibilityDate: '2025-01-15',

  runtimeConfig: {
    glmApiKey: process.env.GLM_API_KEY || '',
    glmEndpoint: process.env.GLM_ENDPOINT || 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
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
      exclude: ['/', '/graph', '/spaces', '/spaces/*', '/trash', '/serendipity', '/settings', '/login', '/signup', '/confirm'],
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
