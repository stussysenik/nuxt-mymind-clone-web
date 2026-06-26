// ─────────────────────────────────────────────────────────────────────────
// Shared design tokens — the UNIVERSAL layer of the MyMind design system.
//
// Philosophy: this is the cross-stack source of truth. The same semantic tokens
// are realized as Tailwind utilities here (Nuxt/Vue shell), the same way they're
// meant to be consumed by the Next, Laravel-Inertia and (generated) Swift shells.
// Components never hardcode values — they read these tokens via the CVA recipes
// in `variants.ts`. Swapping the *values* (e.g. to the Xerox/early-computing
// aesthetic) restyles every shell without touching a single component.
//
// Today these encode the CURRENT look, so adopting them is a pure refactor.
// ─────────────────────────────────────────────────────────────────────────

/** Core scale tokens. The seed Style-Dictionary/Swift generation reads from.
 *  Xerox/early-computing aesthetic: square corners, hard 1-bit shadows. */
export const tokens = {
  radius: { card: 'none', pill: 'none', action: 'none' },
  shadow: { rest: 'none', hover: 'hard', float: 'hard-lg' },
  space: { cardPad: '3', stack: '2', inline: '1' },
  motion: { fast: '120ms', base: '180ms', ease: 'cubic-bezier(0.2, 0, 0, 1)' },
  type: {
    title: { size: 'sm', weight: 'medium', leading: 'snug' },
    body: { size: 'xs' },
    label: { size: '10px', weight: 'medium', tracking: 'wide' }
  }
} as const

/** The canonical card taxonomy, shared by every variant. */
export type CardType =
  | 'article' | 'image' | 'note' | 'product' | 'book'
  | 'video' | 'social' | 'movie' | 'audio'

/**
 * Per-type semantics: the Lucide icon + the accent's raw value (the source of
 * truth for native shells). The web *class* realization lives in `variants.ts`
 * so Tailwind can statically scan it; this stays platform-neutral.
 */
export const cardTypeMeta: Record<CardType, { icon: string, accent: string }> = {
  article: { icon: 'i-lucide-file-text', accent: '#2f5d8a' },
  image: { icon: 'i-lucide-image', accent: '#2e7d5b' },
  note: { icon: 'i-lucide-sticky-note', accent: '#b5852a' },
  product: { icon: 'i-lucide-shopping-bag', accent: '#a23b6e' },
  book: { icon: 'i-lucide-book-open', accent: '#6b4ea3' },
  video: { icon: 'i-lucide-play-circle', accent: '#b23a2e' },
  social: { icon: 'i-lucide-at-sign', accent: '#2b7d92' },
  movie: { icon: 'i-lucide-film', accent: '#4a4f8c' },
  audio: { icon: 'i-lucide-music', accent: '#2e8a7a' }
}

export const cardTypeIcon = (type: string): string =>
  cardTypeMeta[type as CardType]?.icon ?? 'i-lucide-file'
