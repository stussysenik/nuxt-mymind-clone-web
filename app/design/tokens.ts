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
  },
  // Editorial layout — the central "measure". Every primary view renders inside
  // one centered column (~1100px) with breathing gutters, so switching views
  // reads as re-rendering the SAME page (the "chameleon" frame). The web value
  // lives once as the `--editorial-measure` CSS var in assets/css/main.css and is
  // consumed via the `.editorial-shell` utility; this mirror is the cross-stack
  // source of truth for the native shells.
  layout: { measure: '69rem', gutter: '1.5rem' }
} as const

/** The canonical card taxonomy, shared by every variant. */
export type CardType =
  | 'article' | 'image' | 'note' | 'product' | 'book'
  | 'video' | 'social' | 'movie' | 'audio'

// ─────────────────────────────────────────────────────────────────────────
// Icon philosophy — Dieter Rams, "less, but better." (Single source of truth.)
//
//   1. ONE WEIGHT. Every glyph is Phosphor **Light** (`i-ph-*-light`). A single
//      consistent stroke across nav, badges, buttons and empty states reads as
//      one intentional system, not a pile of defaults.
//   2. HONEST, NOT CLEVER. Each glyph is the most conventional representation of
//      its function — a magnifying-glass for search, a trash can for delete — so
//      meaning is instant. No metaphors that need decoding.
//   3. PAIRED ACTIONS, PAIRED GLYPHS. Opposite actions use visually related marks
//      (arrow-left ↔ arrow-right; the counter-clockwise arrow for both undo paths).
//   4. NO DECORATION. An icon earns its place by clarifying an action or a type.
//      Decorative marks are removed, never merely restyled. "As little design as
//      possible."
//
// Names flow through this map (and `variants.ts`); components never embed raw
// `i-ph-*` literals, so the weight/metaphor stays swappable from one place.
// ─────────────────────────────────────────────────────────────────────────

/**
 * Per-type semantics: the Phosphor Light icon, the accent's raw value (the
 * source of truth for native shells), and the plural display label used by the
 * feed pills and the ⌘K palette. The web *class* realization lives in
 * `variants.ts` so Tailwind can statically scan it; this stays platform-neutral.
 */
export const cardTypeMeta: Record<CardType, { icon: string, accent: string, label: string }> = {
  article: { icon: 'i-ph-file-text-light', accent: '#2f5d8a', label: 'Articles' },
  image: { icon: 'i-ph-image-light', accent: '#2e7d5b', label: 'Images' },
  note: { icon: 'i-ph-note-light', accent: '#b5852a', label: 'Notes' },
  product: { icon: 'i-ph-shopping-bag-light', accent: '#a23b6e', label: 'Products' },
  book: { icon: 'i-ph-book-open-light', accent: '#6b4ea3', label: 'Books' },
  video: { icon: 'i-ph-play-circle-light', accent: '#b23a2e', label: 'Videos' },
  social: { icon: 'i-ph-at-light', accent: '#2b7d92', label: 'Social' },
  movie: { icon: 'i-ph-film-strip-light', accent: '#4a4f8c', label: 'Movies' },
  audio: { icon: 'i-ph-music-note-light', accent: '#2e8a7a', label: 'Audio' }
}

export const cardTypeIcon = (type: string): string =>
  cardTypeMeta[type as CardType]?.icon ?? 'i-ph-file-light'

export const cardTypeLabel = (type: string): string =>
  cardTypeMeta[type as CardType]?.label ?? type
