<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <NavBar />

    <main class="pt-20 pb-32 px-4 md:px-6 max-w-screen-2xl mx-auto">
      <h1 class="text-sm font-medium text-neutral-500 mb-6">Trash</h1>

      <div v-if="cards.length === 0" class="flex flex-col items-center justify-center py-32 text-neutral-400">
        <UIcon name="i-lucide-trash-2" class="w-10 h-10 mb-3 opacity-30" />
        <p class="text-sm">Trash is empty.</p>
      </div>

      <MasonryGrid v-else :gap="12">
        <div
          v-for="card in cards"
          :key="card.id"
          class="relative bg-white dark:bg-neutral-900 rounded-xl overflow-hidden border border-neutral-100 dark:border-neutral-800"
        >
          <img v-if="card.image_url" :src="card.image_url" :alt="card.title ?? ''" class="w-full object-cover opacity-60">
          <div class="p-3">
            <p class="text-sm font-medium text-neutral-700 dark:text-neutral-300 line-clamp-3">{{ card.title }}</p>
            <button
              class="mt-2 text-xs px-2.5 py-1 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:opacity-90"
              @click="restore(card.id)"
            >
              <UIcon name="i-lucide-undo-2" class="w-3 h-3 inline mr-1" />Restore
            </button>
          </div>
        </div>
      </MasonryGrid>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Card } from '~/types'

useSeoMeta({ title: 'Trash — mymind' })

const cards = ref<Card[]>([])
const step = useStepFeedback()

async function load() {
  const data = await $fetch<{ cards: Card[] }>('/api/cards', { query: { deleted: true } })
  cards.value = data.cards
}

async function restore(id: string) {
  await step.run(
    () => $fetch(`/api/cards/${id}/restore`, { method: 'POST' }),
    {
      optimistic: () => { cards.value = cards.value.filter(c => c.id !== id) },
      rollback: () => { load() },
    },
  )
}

onMounted(load)
</script>
