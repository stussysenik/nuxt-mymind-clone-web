import { proxyActivities } from '@temporalio/workflow'
import type * as activities from './activities'
import type { CardType } from '~/types'

const { enrichCardActivity, updateCardActivity } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
  retry: {
    maximumAttempts: 5,
    initialInterval: '2s',
  }
})

export async function processCardWorkflow(
  cardId: string, 
  input: { url?: string | null, title?: string | null, text?: string | null, type: CardType }
): Promise<void> {
  const enriched = await enrichCardActivity(input)
  
  await updateCardActivity(cardId, {
    title: enriched.title,
    content: enriched.summary || (input.text ?? null),
    tags: enriched.tags
  })
}
