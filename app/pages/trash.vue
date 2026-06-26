<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <NavBar />

    <main class="pt-20 pb-32 px-4 md:px-6 max-w-screen-2xl mx-auto">
      <h1 class="text-sm font-medium text-neutral-500 mb-6">
        Trash
      </h1>

      <div v-if="cards.length === 0" class="flex flex-col items-center justify-center py-32 text-neutral-400">
        <UIcon name="i-lucide-trash-2" class="w-10 h-10 mb-3 opacity-30" />
        <p class="text-sm">Trash is empty.</p>
      </div>

      <MasonryGrid v-else :gap="12">
        <div v-for="card in cards" :key="card.id" class="relative">
          <MindCard :card="card" @open="() => {}" @delete="() => {}" />
          <div class="absolute inset-0 bg-neutral-900/5 rounded-xl pointer-events-none" />
        </div>
      </MasonryGrid>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Card } from '~/types'

useSeoMeta({ title: 'Trash — mymind' })

const cards = ref<Card[]>([])

onMounted(async () => {
  const data = await $fetch<{ cards: Card[] }>('/api/cards', {
    query: { deleted: true },
  })
  cards.value = data.cards
})
</script>
