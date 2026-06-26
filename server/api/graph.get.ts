import type { Card, CardType } from '~/types'
import { getCardRepo } from '../utils/cardRepo'

/**
 * Knowledge-graph data. Nodes = cards, edges = shared-tag co-occurrence
 * (weight = shared tag count). Tag-overlap is the current heuristic; the
 * SurrealDB roadmap replaces it with thresholded kNN over embeddings.
 */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const minWeight = Number(query.minWeight ?? 1)
  const cap = Number(query.limit ?? 200)

  const { cards: full } = await getCardRepo().list({ view: 'active', limit: cap })
  const cards = full as Pick<Card, 'id' | 'title' | 'type' | 'tags'>[]

  const edges: Array<{ source: string; target: string; weight: number }> = []
  const degree: Record<string, number> = {}
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const a = cards[i]!
      const b = cards[j]!
      const shared = (a.tags ?? []).filter(t => (b.tags ?? []).includes(t))
      if (shared.length >= minWeight) {
        edges.push({ source: a.id, target: b.id, weight: shared.length })
        degree[a.id] = (degree[a.id] ?? 0) + 1
        degree[b.id] = (degree[b.id] ?? 0) + 1
      }
    }
  }

  const nodes = cards.map(c => ({
    id: c.id,
    label: (c.title ?? 'Untitled').slice(0, 40),
    type: c.type,
    tags: c.tags ?? [],
    size: 4 + Math.min(degree[c.id] ?? 0, 12)
  }))

  const byType: Record<string, number> = {}
  const tagCounts: Record<string, number> = {}
  for (const c of cards) {
    byType[c.type] = (byType[c.type] ?? 0) + 1
    for (const t of c.tags ?? []) tagCounts[t] = (tagCounts[t] ?? 0) + 1
  }
  const topTags = Object.entries(tagCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15)
    .map(([tag, count]) => ({ tag, count }))

  return {
    nodes,
    edges,
    stats: { total: cards.length, byType: byType as Record<CardType, number>, topTags }
  }
})
