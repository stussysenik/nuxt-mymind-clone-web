<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <ClientOnly><AmbientCanvas /></ClientOnly>
    <NavBar @search="onSearch" />

    <main class="pt-20 pb-32 px-4 md:px-6 max-w-screen-2xl mx-auto">
      <!-- Filter pills -->
      <div class="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-none">
        <button
          v-for="f in FILTERS"
          :key="f.value"
          :class="[
            'shrink-0 text-xs px-3 py-1.5 rounded-full border transition-colors',
            activeFilter === f.value
              ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
              : 'border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:border-neutral-400',
          ]"
          @click="setFilter(f.value)"
        >
          {{ f.label }}
        </button>
      </div>

      <!-- Empty state -->
      <div v-if="!loading && displayCards.length === 0" class="flex flex-col items-center justify-center py-32 text-neutral-400">
        <UIcon name="i-lucide-brain" class="w-10 h-10 mb-3 opacity-30" />
        <p class="text-sm">Your mind is empty. Start saving.</p>
      </div>

      <!-- Masonry grid -->
      <MasonryGrid v-else :gap="12">
        <MindCard
          v-for="card in displayCards"
          :key="card.id"
          :card="card"
          @open="openCard"
          @delete="removeCard"
        />
      </MasonryGrid>

      <div v-if="loading" class="flex justify-center py-12">
        <UIcon name="i-lucide-loader-2" class="w-5 h-5 animate-spin text-neutral-400" />
      </div>
    </main>

    <SaveBar @saved="onSaved" />

    <CardDetailModal
      :card="detail"
      @close="detail = null"
      @update="onUpdate"
      @archive="onArchive"
      @delete="onDeleteFromModal"
    />
  </div>
</template>

<script setup lang="ts">
import type { Card } from '~/types'

useSeoMeta({ title: 'mymind' })

const FILTERS = [
  { label: 'All', value: '' },
  { label: 'Articles', value: 'article' },
  { label: 'Images', value: 'image' },
  { label: 'Notes', value: 'note' },
  { label: 'Videos', value: 'video' },
  { label: 'Books', value: 'book' },
  { label: 'Products', value: 'product' },
]

const { cards, loading, fetchCards, deleteCard, updateCard, archiveCard, searchCards } = useCards()
const activeFilter = ref('')
const searchResults = ref<Card[] | null>(null)
const detail = ref<Card | null>(null)

const displayCards = computed(() => searchResults.value ?? cards.value)

await fetchCards()

async function setFilter(type: string) {
  activeFilter.value = type
  searchResults.value = null
  await fetchCards({ type: type || undefined })
}

async function onSearch(q: string) {
  if (!q.trim()) {
    searchResults.value = null
    return
  }
  searchResults.value = await searchCards(q)
}

function openCard(card: Card) {
  detail.value = card
}

async function removeCard(id: string) {
  await deleteCard(id)
}

async function onUpdate(id: string, patch: { title?: string; tags?: string[]; content?: string }) {
  await updateCard(id, patch)
}

async function onArchive(id: string) {
  await archiveCard(id)
  detail.value = null
}

async function onDeleteFromModal(id: string) {
  await deleteCard(id)
  detail.value = null
}

function onSaved(_id: string) {
  // Card already optimistically inserted by composable
}
</script>
