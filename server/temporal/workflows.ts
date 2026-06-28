import { proxyActivities } from '@temporalio/workflow'
import type * as activities from './activities'
import type { CardType } from '~/types'

const { enrichCardActivity, scrapeCardActivity, updateCardActivity } = proxyActivities<typeof activities>({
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
  // Scrape Open Graph metadata (thumbnail + title) before AI enrichment, so a
  // URL save lands with a real image. Each step is a retried activity.
  const scraped = input.url ? await scrapeCardActivity(input.url) : null

  const enriched = await enrichCardActivity({
    ...input,
    title: input.title ?? scraped?.title ?? null,
    text: input.text ?? scraped?.description ?? null
  })

  await updateCardActivity(cardId, {
    title: enriched.title,
    content: enriched.summary || scraped?.description || (input.text ?? null),
    tags: enriched.tags,
    ...(scraped?.image ? { image_url: scraped.image } : {})
  })
}
