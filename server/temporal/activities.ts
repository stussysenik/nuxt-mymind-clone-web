import { enrichCard } from '../utils/nim'
import { getCardRepo } from '../utils/cardRepo'
import type { CardType } from '~/types'

export async function enrichCardActivity(input: { url?: string | null, title?: string | null, text?: string | null, type: CardType }) {
  try {
    return await enrichCard(input)
  } catch (error) {
    throw error // Let Temporal handle retries
  }
}

export async function updateCardActivity(id: string, patch: { title?: string, content?: string | null, tags?: string[] }) {
  const repo = getCardRepo()
  await repo.update(id, patch)
}
