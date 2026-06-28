<template>
  <div class="min-h-screen bg-paper">
    <NavBar />

    <main id="main" class="pt-20 pb-32 editorial-shell">
      <h1 class="text-xs font-medium uppercase tracking-wider text-muted mb-6">Archive</h1>

      <div v-if="cards.length === 0" class="flex flex-col items-center justify-center py-32 text-muted">
        <UIcon name="i-ph-archive-light" class="w-10 h-10 mb-3 opacity-40" />
        <p class="text-sm">Nothing archived yet.</p>
      </div>

      <MasonryGrid v-else :gap="12">
        <div
          v-for="card in cards"
          :key="card.id"
          :class="[panel(), 'relative overflow-hidden']"
        >
          <img v-if="card.image_url" :src="card.image_url" :alt="card.title ?? ''" class="w-full object-cover opacity-70 border-b-2 border-line">
          <div class="p-3">
            <p class="text-sm font-medium text-muted line-clamp-3">{{ card.title }}</p>
            <button
              :class="[actionButton({ variant: 'solid', size: 'sm' }), 'mt-2']"
              @click="restore(card.id)"
            >
              <UIcon name="i-ph-arrow-counter-clockwise-light" class="w-3 h-3 mr-1" />Unarchive
            </button>
          </div>
        </div>
      </MasonryGrid>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Card } from '~/types'
import { panel, actionButton } from '~/design/variants'

useSeoMeta({ title: 'Archive — mymind' })

const cards = ref<Card[]>([])
const step = useStepFeedback()

async function load() {
  const data = await $fetch<{ cards: Card[] }>('/api/cards', { query: { archived: true } })
  cards.value = data.cards
}

async function restore(id: string) {
  await step.run(
    // Loosely typed to dodge Nuxt's typed-routes depth limit on dynamic URLs.
    () => ($fetch as (u: string, o?: Record<string, unknown>) => Promise<unknown>)(`/api/cards/${id}/restore`, { method: 'POST' }),
    {
      optimistic: () => { cards.value = cards.value.filter(c => c.id !== id) },
      rollback: () => { load() },
    },
  )
}

onMounted(load)
</script>
