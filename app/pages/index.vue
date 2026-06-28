<template>
  <div class="min-h-screen bg-paper">
    <ClientOnly><AmbientCanvas /></ClientOnly>
    <NavBar @search="onSearch" />

    <main id="main" class="pt-20 pb-32 editorial-shell">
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

        <!-- ⌘K: the command spine — every action + the dev engine switcher. -->
        <button
          class="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 border-2 border-line bg-surface text-muted hover:bg-surface-2 transition-colors"
          title="Command menu"
          aria-label="Open command palette"
          @click="cmdkOpen = true"
        >
          <UIcon
            name="i-ph-command-light"
            class="w-3.5 h-3.5"
          />
          <Kbd keys="mod+k" />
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

      <!-- Error: distinct from empty, with a retry. -->
      <FeedState
        v-if="error && !displayCards.length"
        state="error"
        message="Couldn't load your mind."
        @retry="refetch"
      />

      <!-- Empty state -->
      <FeedState
        v-else-if="!loading && displayCards.length === 0"
        state="empty"
        :message="searchResults ? 'Nothing matches that search.' : 'Your mind is empty. Start saving.'"
      />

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
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <span class="sr-only">Loading more cards…</span>
        <UIcon
          name="i-ph-circle-notch-light"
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
  { label: 'Grid', value: 'grid' as const, icon: 'i-ph-squares-four-light' },
  { label: 'List', value: 'list' as const, icon: 'i-ph-list-bullets-light' }
]

// Stable display order for grouped sections.
const TYPE_ORDER: CardType[] = ['article', 'image', 'note', 'video', 'book', 'product', 'social', 'movie', 'audio']

const { cards, loading, error, fetchCards, deleteCard, updateCard, archiveCard, searchCards } = useCards()
// Shared with <CommandPalette>: the button opens the same ⌘K palette.
const cmdkOpen = useState('cmdk-open', () => false)
const activeFilter = ref('')
const view = ref<'grid' | 'list'>('grid')
const searchResults = ref<Card[] | null>(null)
const detail = ref<Card | null>(null)

// `v` cycles the chameleon view (grid ↔ list) from the keyboard.
const { register } = useKeyboard()
register({
  id: 'cycle-view',
  keys: 'v',
  label: 'Toggle grid / list view',
  group: 'View',
  run: () => { view.value = view.value === 'grid' ? 'list' : 'grid' }
})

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

// Retry from the error state — reload the first page.
async function refetch() {
  total.value = await fetchCards({ limit: PAGE })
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

// Stale-cancellation: a slow earlier response must never overwrite a later
// query's results. Each call takes a sequence number; only the latest wins.
let searchSeq = 0
async function onSearch(q: string) {
  if (!q.trim()) {
    searchSeq++ // invalidate any in-flight request
    searchResults.value = null
    return
  }
  const seq = ++searchSeq
  const res = await searchCards(q)
  if (seq === searchSeq) searchResults.value = res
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
