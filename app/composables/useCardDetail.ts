import type { Card } from '~/types'

// ─────────────────────────────────────────────────────────────────────────
// useCardDetail — the one way to open a card's detail view, from anywhere.
//
// The selected card lives in SSR-safe shared state, and <CardDetailModal> is
// mounted once globally (app.vue). So the feed, the ⌘K launcher, or any future
// surface all open a card the same way: `open(card)`. The modal isn't owned by
// any single page — it's an app-wide capability.
// ─────────────────────────────────────────────────────────────────────────

export function useCardDetail() {
  const card = useState<Card | null>('detail-card', () => null)
  const open = (c: Card) => { card.value = c }
  const close = () => { card.value = null }
  return { card, open, close }
}
