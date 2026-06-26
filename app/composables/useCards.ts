import type { Card, SaveCardRequest } from '~/types'

export function useCards() {
  const cards = useState<Card[]>('cards', () => [])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchCards(params?: { type?: string; tag?: string; offset?: number }) {
    loading.value = true
    error.value = null
    try {
      const data = await $fetch<{ cards: Card[]; total: number }>('/api/cards', { query: params })
      if (params?.offset && params.offset > 0) {
        cards.value.push(...data.cards)
      }
      else {
        cards.value = data.cards
      }
      return data.total
    }
    catch (e: unknown) {
      error.value = e instanceof Error ? e.message : 'Failed to fetch cards'
      return 0
    }
    finally {
      loading.value = false
    }
  }

  async function saveCard(req: SaveCardRequest): Promise<string | null> {
    // Optimistic insert — add placeholder immediately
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
      archived_at: null,
    }
    cards.value = [optimisticCard, ...cards.value]

    try {
      const res = await $fetch<{ id: string; status: string }>('/api/save', {
        method: 'POST',
        body: req,
      })
      // Replace temp card with real id
      const idx = cards.value.findIndex(c => c.id === tempId)
      if (idx !== -1) {
        cards.value[idx] = { ...cards.value[idx]!, id: res.id }
      }
      return res.id
    }
    catch (e: unknown) {
      // Rollback
      cards.value = cards.value.filter(c => c.id !== tempId)
      error.value = e instanceof Error ? e.message : 'Save failed'
      return null
    }
  }

  async function deleteCard(id: string) {
    cards.value = cards.value.filter(c => c.id !== id)
    try {
      await $fetch(`/api/cards/${id}`, { method: 'DELETE' })
    }
    catch {
      await fetchCards()
    }
  }

  async function searchCards(q: string): Promise<Card[]> {
    if (!q.trim()) return []
    const data = await $fetch<{ cards: Card[] }>('/api/search', { query: { q } })
    return data.cards
  }

  return { cards, loading, error, fetchCards, saveCard, deleteCard, searchCards }
}
