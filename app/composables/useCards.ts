import type { Card, SaveCardRequest, CardType } from '~/types'
import { toLocalCard } from '~/lib/api'

// URL → card type heuristic. It lives client-side now: the shared API's
// `POST /v1/cards` takes an explicit type, so the shell classifies before saving
// (ported verbatim from the old server save route). Enrichment itself — scrape,
// AI tags, embedding — is the API's job and runs in the background after create.
const URL_TYPE_MAP: Record<string, CardType> = {
  'youtube.com': 'video', 'youtu.be': 'video', 'tiktok.com': 'video',
  'twitter.com': 'social', 'x.com': 'social', 'instagram.com': 'social',
  'reddit.com': 'social', 'linkedin.com': 'social', 'goodreads.com': 'book',
  'amazon.com': 'product', 'spotify.com': 'audio', 'pinterest.com': 'image',
}

function detectType(url?: string | null, explicit?: CardType): CardType {
  if (explicit) return explicit
  if (!url) return 'note'
  try {
    const host = new URL(url).hostname.replace('www.', '')
    for (const [domain, type] of Object.entries(URL_TYPE_MAP)) {
      if (host.includes(domain)) return type
    }
  } catch { /* not a URL — fall through */ }
  return 'article'
}

export function useCards() {
  const api = useMymindApi()
  const cards = useState<Card[]>('cards', () => [])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const step = useStepFeedback()

  async function fetchCards(params?: { view?: 'active' | 'archived' | 'deleted', type?: string, tag?: string, offset?: number, limit?: number }) {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await api.v1.cards.get({
        query: {
          view: params?.view ?? 'active',
          type: params?.type,
          tag: params?.tag,
          limit: params?.limit ?? 50,
          offset: params?.offset ?? 0,
        },
      })
      if (err || !data) throw new Error('Failed to fetch cards')
      const mapped = data.cards.map(toLocalCard)
      if (params?.offset && params.offset > 0) {
        cards.value.push(...mapped)
      } else {
        cards.value = mapped
      }
      return data.total
    } catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to fetch cards'
      return 0
    } finally {
      loading.value = false
    }
  }

  async function saveCard(req: SaveCardRequest): Promise<string | null> {
    const tempId = `temp-${Date.now()}`
    const type = detectType(req.url, req.type)
    const optimisticCard: Card = {
      id: tempId,
      user_id: 'me',
      type,
      title: req.title ?? req.url ?? 'Saving…',
      content: req.text ?? null,
      url: req.url ?? null,
      image_url: req.image_url ?? null,
      tags: [],
      metadata: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
      archived_at: null
    }

    const res = await step.run(
      async () => {
        const { data, error: err } = await api.v1.cards.post({
          type,
          url: req.url ?? null,
          title: req.title ?? null,
          content: req.text ?? null,
          image_url: req.image_url ?? null,
          metadata: { source: req.source ?? 'web' },
        })
        if (err || !data) throw new Error('Save failed')
        return data
      },
      {
        subSteps: [
          { key: 'scraping', label: 'Reading…' },
          { key: 'classifying', label: 'Tagging…' },
          { key: 'embedding', label: 'Indexing…' }
        ],
        optimistic: () => { cards.value = [optimisticCard, ...cards.value] },
        rollback: () => { cards.value = cards.value.filter(c => c.id !== tempId) }
      }
    )

    if (res) {
      const real = toLocalCard(res)
      const idx = cards.value.findIndex(c => c.id === tempId)
      if (idx !== -1) cards.value[idx] = real
      return real.id
    }
    error.value = 'Save failed'
    return null
  }

  async function deleteCard(id: string) {
    const snapshot = cards.value
    await step.run(
      async () => { const { error: err } = await api.v1.cards({ id }).delete(); if (err) throw new Error('Delete failed') },
      {
        optimistic: () => { cards.value = cards.value.filter(c => c.id !== id) },
        rollback: () => { cards.value = snapshot }
      }
    )
  }

  async function updateCard(id: string, patch: Partial<Pick<Card, 'title' | 'tags' | 'content'>>) {
    const snapshot = cards.value
    await step.run(
      async () => { const { error: err } = await api.v1.cards({ id }).patch(patch); if (err) throw new Error('Update failed') },
      {
        optimistic: () => {
          cards.value = cards.value.map(c => c.id === id ? { ...c, ...patch } : c)
        },
        rollback: () => { cards.value = snapshot }
      }
    )
  }

  async function archiveCard(id: string) {
    const snapshot = cards.value
    await step.run(
      async () => { const { error: err } = await api.v1.cards({ id }).archive.post(); if (err) throw new Error('Archive failed') },
      {
        optimistic: () => { cards.value = cards.value.filter(c => c.id !== id) },
        rollback: () => { cards.value = snapshot }
      }
    )
  }

  async function searchCards(q: string): Promise<Card[]> {
    if (!q.trim()) return []
    const res = await step.run(
      async () => {
        const { data, error: err } = await api.v1.search.get({ query: { q } })
        if (err || !data) throw new Error('Search failed')
        return data.cards.map(toLocalCard)
      }
    )
    return res ?? []
  }

  return { cards, loading, error, fetchCards, saveCard, deleteCard, updateCard, archiveCard, searchCards }
}
