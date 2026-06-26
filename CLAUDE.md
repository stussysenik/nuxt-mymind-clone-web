# nuxt-mymind-clone-web

**MyMind Visual Knowledge Manager — Nuxt 3 implementation**

This is the Nuxt.js variant of the MyMind multi-framework A/B comparison. The product spec is identical across all variants; only the framework idioms differ.

## Framework Variant Map

| Repo | Framework |
|------|-----------|
| `mymind-clone-web` | Next.js 16 + React 19 |
| `redwood-mymind-clone-web` | Laravel + Vite |
| `nuxt-mymind-clone-web` | **Nuxt 3 + Vue 3** (this repo) |

## Product Identity

**MyMind** is a privacy-first, AI-powered visual knowledge manager.
- **Visual Primacy**: Masonry grid, no list views
- **Anti-Tool**: Zero config, no folders
- **Speed First**: <200ms optimistic UI (save card → show immediately, enrich in background)
- **Privacy Default**: Supabase with row-level security

## Tech Stack

- **Framework**: Nuxt 3 (Nitro server, file-based routing)
- **UI**: @nuxt/ui + Tailwind CSS 4
- **Database**: Supabase (PostgreSQL) — shared schema with other variants
- **Auth**: @nuxtjs/supabase (OAuth + email/password)
- **AI**: GLM-4.7 API (server-side via `server/utils/glm.ts`)
- **State**: Vue composables (`app/composables/`) + `useState` for SSR-safe shared state

## Key Architecture Decisions

**Nuxt idioms used:**
- `server/api/*.ts` → Nitro server routes (replaces Next.js `app/api/*/route.ts`)
- `app/composables/useCards.ts` → replaces React hooks
- `useState()` → SSR-safe reactive state (replaces React `useState` + SWR)
- `useRuntimeConfig()` → replaces `process.env` in server context
- `defineEventHandler` → replaces `NextRequest/NextResponse`

**Optimistic saving flow (identical to Next.js variant):**
1. User pastes URL or types note into `SaveBar`
2. Composable inserts temp card immediately (client state)
3. `POST /api/save` persists bare card, returns real ID
4. Background: `enrichCard()` calls GLM, updates title/tags/summary in Supabase
5. Next card fetch picks up enriched data

## Database Schema

Shared with the Next.js variant. Run `supabase/schema.sql` in your Supabase project.

## Dev Setup

```bash
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, GLM_API_KEY
pnpm install
pnpm dev   # http://localhost:3838
```

## Port

Dev server runs on **:3838** to avoid conflicts with the Next.js variant (:3737).
