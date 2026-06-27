<template>
  <div class="min-h-screen bg-paper">
    <ClientOnly><AmbientCanvas /></ClientOnly>
    <NavBar @search="onSearch" />

    <main class="pt-20 pb-32 px-4 md:px-6 max-w-screen-2xl mx-auto">
      <!-- Controls: filter pills (scroll) + view toggle -->
      <div class="flex items-center gap-3 mb-6">
        <div class="flex gap-2 overflow-x-auto pb-1 scrollbar-none flex-1">
          <button
            v-for="f in filters"
            :key="f.value"
            :class="filterPill({ active: activeFilter === f.value })"
            @click="setFilter(f.value)"
          >
            {{ f.label }}
            <span
              v-if="counts[f.value]"
              class="ml-1 opacity-60"
            >{{ counts[f.value] }}</span>
          </button>
        </div>

        <!-- Pick one colour → the whole app re-skins (math derives the palette). -->
        <ThemePicker class="shrink-0" />

        <!-- ⌘K: swap the animation engine and feel the difference. -->
        <button
          class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-line bg-surface text-muted hover:bg-surface-2 transition-colors"
          title="Switch animation engine (⌘K)"
          aria-label="Switch animation engine"
          @click="cmdkOpen = true"
        >
          <UIcon
            name="i-lucide-sparkles"
            class="w-3.5 h-3.5"
          />
          <kbd class="text-[10px] tracking-wide">⌘K</kbd>
        </button>

        <div class="shrink-0 flex border-2 border-line">
          <button
            v-for="opt in VIEWS"
            :key="opt.value"
            :class="[
              'p-1.5 transition-colors',
              view === opt.value ? 'bg-ink text-paper' : 'bg-surface text-muted hover:bg-surface-2'
            ]"
            :aria-label="opt.label"
            :aria-pressed="view === opt.value"
            @click="view = opt.value"
          >
            <UIcon
              :name="opt.icon"
              class="w-4 h-4"
            />
          </button>
        </div>
      </div>

      <!-- Empty state -->
      <div
        v-if="!loading && displayCards.length === 0"
        class="flex flex-col items-center justify-center py-32 text-muted"
      >
        <UIcon
          name="i-lucide-brain"
          class="w-10 h-10 mb-3 opacity-40"
        />
        <p class="text-sm">
          {{ searchResults ? 'Nothing matches that search.' : 'Your mind is empty. Start saving.' }}
        </p>
      </div>

      <!-- Grid view: container-query masonry -->
      <MasonryGrid
        v-else-if="view === 'grid'"
        :gap="12"
      >
        <MindCard
          v-for="(card, index) in displayCards"
          :key="card.id"
          :card="card"
          :index="index"
          @open="openCard"
          @delete="removeCard"
        />
      </MasonryGrid>

      <!-- List view: grouped-by-type, container-query rows -->
      <FeedList
        v-else
        :groups="groups"
        @open="openCard"
        @delete="removeCard"
      />

      <!-- Load more: reach the full populated set on demand without mounting
           thousands of animated cards up front. -->
      <div
        v-if="hasMore && !loading"
        class="flex justify-center pt-10"
      >
        <button
          :class="actionButton({ variant: 'subtle', size: 'lg' })"
          @click="loadMore"
        >
          Load more
          <span class="opacity-60">{{ loaded }} / {{ total }}</span>
        </button>
      </div>

      <div
        v-if="loading"
        class="flex justify-center py-12"
      >
        <UIcon
          name="i-lucide-loader-2"
          class="w-5 h-5 animate-spin text-muted"
        />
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
import type { Card, CardType } from '~/types'
import { filterPill, actionButton } from '~/design/variants'

useSeoMeta({ title: 'mymind' })

// Plural pill labels per type. The pill SET is derived from the data (below), so
// only types that actually exist appear — no dead "Images"/"Books" pill matching
// zero cards, and high-volume types like Social are never hidden.
const TYPE_LABELS: Record<CardType, string> = {
  article: 'Articles', image: 'Images', note: 'Notes', product: 'Products',
  book: 'Books', video: 'Videos', social: 'Social', movie: 'Movies', audio: 'Audio'
}

const PAGE = 250

const VIEWS = [
  { label: 'Grid', value: 'grid' as const, icon: 'i-lucide-layout-grid' },
  { label: 'List', value: 'list' as const, icon: 'i-lucide-list' }
]

// Stable display order for grouped sections.
const TYPE_ORDER: CardType[] = ['article', 'image', 'note', 'video', 'book', 'product', 'social', 'movie', 'audio']

const { cards, loading, fetchCards, deleteCard, updateCard, archiveCard, searchCards } = useCards()
// Shared with <CommandPalette>: the button opens the same ⌘K palette.
const cmdkOpen = useState('cmdk-open', () => false)
const activeFilter = ref('')
const view = ref<'grid' | 'list'>('grid')
const searchResults = ref<Card[] | null>(null)
const detail = ref<Card | null>(null)

const total = ref(0)

// Fetch a generous first page; filter + group live entirely client-side so
// switching types/views is instant (the magic-DX feel) — no refetch flash.
// More cards stream in via Load more, so the feed reaches 100% on demand.
if (!cards.value.length) total.value = await fetchCards({ limit: PAGE })

const loaded = computed(() => cards.value.length)
const hasMore = computed(() => !searchResults.value && loaded.value < total.value)

async function loadMore() {
  total.value = await fetchCards({ limit: PAGE, offset: cards.value.length })
}

const source = computed(() => searchResults.value ?? cards.value)

const displayCards = computed(() =>
  activeFilter.value
    ? source.value.filter(c => c.type === activeFilter.value)
    : source.value
)

// Per-type counts for the filter pills — the "100% populated" signal.
const counts = computed<Record<string, number>>(() => {
  const acc: Record<string, number> = { '': source.value.length }
  for (const c of source.value) acc[c.type] = (acc[c.type] ?? 0) + 1
  return acc
})

// Pills derived from what's actually loaded — correct by construction.
const filters = computed(() => [
  { label: 'All', value: '' },
  ...TYPE_ORDER.filter(t => counts.value[t]).map(t => ({ label: TYPE_LABELS[t], value: t }))
])

const groups = computed(() => {
  const byType = new Map<CardType, Card[]>()
  for (const c of displayCards.value) {
    const arr = byType.get(c.type) ?? []
    arr.push(c)
    byType.set(c.type, arr)
  }
  return TYPE_ORDER.filter(t => byType.has(t)).map(t => ({ type: t, cards: byType.get(t)! }))
})

function setFilter(type: string) {
  activeFilter.value = type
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

async function onUpdate(id: string, patch: { title?: string, tags?: string[], content?: string }) {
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
