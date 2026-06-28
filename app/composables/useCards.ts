import type { Card, SaveCardRequest } from '~/types'

// Nuxt's typed-routes matcher recurses past TS's instantiation-depth limit when
// $fetch is given a dynamic `/api/cards/${id}` URL (a known framework issue).
// One loosely-typed indirection sidesteps it for every dynamic mutation; the
// static reads/writes below keep full $fetch route typing.
const apiFetch = $fetch as (url: string, opts?: Record<string, unknown>) => Promise<unknown>

export function useCards() {
  const cards = useState<Card[]>('cards', () => [])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const step = useStepFeedback()

  async function fetchCards(params?: { type?: string, tag?: string, offset?: number, limit?: number }) {
    loading.value = true
    error.value = null
    try {
      const data = await $fetch<{ cards: Card[], total: number }>('/api/cards', { query: params })
      if (params?.offset && params.offset > 0) {
        cards.value.push(...data.cards)
      } else {
        cards.value = data.cards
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
    const optimisticCard: Card = {
      id: tempId,
      user_id: 'demo-user',
      type: req.type ?? 'article',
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
      () => $fetch<{ id: string, status: string }>('/api/save', { method: 'POST', body: req }),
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
      const idx = cards.value.findIndex(c => c.id === tempId)
      if (idx !== -1) cards.value[idx] = { ...cards.value[idx]!, id: res.id }
      return res.id
    }
    error.value = 'Save failed'
    return null
  }

  async function deleteCard(id: string) {
    const snapshot = cards.value
    await step.run(
      () => apiFetch(`/api/cards/${id}`, { method: 'DELETE' }),
      {
        optimistic: () => { cards.value = cards.value.filter(c => c.id !== id) },
        rollback: () => { cards.value = snapshot }
      }
    )
  }

  async function updateCard(id: string, patch: Partial<Pick<Card, 'title' | 'tags' | 'content'>>) {
    const snapshot = cards.value
    await step.run(
      () => apiFetch(`/api/cards/${id}`, { method: 'PATCH', body: patch }),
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
      () => apiFetch(`/api/cards/${id}/archive`, { method: 'POST' }),
      {
        optimistic: () => { cards.value = cards.value.filter(c => c.id !== id) },
        rollback: () => { cards.value = snapshot }
      }
    )
  }

  async function searchCards(q: string): Promise<Card[]> {
    if (!q.trim()) return []
    const data = await step.run(
      () => $fetch<{ cards: Card[] }>('/api/search', { query: { q } })
    )
    return data?.cards ?? []
  }

  return { cards, loading, error, fetchCards, saveCard, deleteCard, updateCard, archiveCard, searchCards }
}
