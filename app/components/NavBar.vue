<template>
  <header class="fixed top-0 inset-x-0 z-40 h-14 flex items-center px-4 md:px-6 bg-surface border-b-2 border-line">
    <NuxtLink
      to="/"
      aria-label="mymind — home"
      class="flex items-center gap-1.5 text-sm font-semibold tracking-tight text-ink mr-6 lowercase"
    >
      <UIcon name="i-ph-squares-four-light" class="w-4 h-4" />
      mymind
    </NuxtLink>

    <!-- Search -->
    <div class="flex-1 max-w-sm relative">
      <UIcon name="i-ph-magnifying-glass-light" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-faint" />
      <input
        ref="searchEl"
        v-model="searchQuery"
        type="search"
        placeholder="Search your mind…"
        aria-label="Search your mind"
        :class="[inputBox({ size: 'sm' }), 'pl-8']"
        @input="onInput"
      >
    </div>

    <nav class="ml-auto flex items-center gap-0.5 text-muted">
      <NuxtLink
        v-for="link in LINKS"
        :key="link.to"
        :to="link.to"
        :title="link.label"
        :aria-label="link.label"
        :class="iconButton()"
      >
        <UIcon :name="link.icon" class="w-4 h-4" />
      </NuxtLink>
    </nav>
  </header>
</template>

<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { inputBox, iconButton } from '~/design/variants'

const emit = defineEmits<{
  search: [query: string]
}>()

// Order mirrors the canonical Next.js variant: primary tabs
// (Everything → Spaces → Serendipity → Graph) then secondary
// (Archive → Trash → Settings).
const LINKS = [
  { to: '/', icon: 'i-ph-squares-four-light', label: 'Everything' },
  { to: '/spaces', icon: 'i-ph-sparkle-light', label: 'Spaces' },
  { to: '/serendipity', icon: 'i-ph-shuffle-light', label: 'Serendipity' },
  { to: '/graph', icon: 'i-ph-graph-light', label: 'Knowledge graph' },
  { to: '/archive', icon: 'i-ph-archive-light', label: 'Archive' },
  { to: '/trash', icon: 'i-ph-trash-light', label: 'Trash' },
  { to: '/settings', icon: 'i-ph-gear-light', label: 'Settings' }
]

const searchQuery = ref('')
const searchEl = ref<HTMLInputElement | null>(null)

// Debounce the search emit (~180ms trailing) so a fast typist issues one settled
// query, not one request per keystroke. An emptied query restores the feed
// immediately with no request (the parent treats '' as "show everything").
const DEBOUNCE_MS = 180
let timer: ReturnType<typeof setTimeout> | null = null

function onInput() {
  if (timer) clearTimeout(timer)
  if (!searchQuery.value.trim()) {
    emit('search', '')
    return
  }
  timer = setTimeout(() => emit('search', searchQuery.value), DEBOUNCE_MS)
}

onBeforeUnmount(() => { if (timer) clearTimeout(timer) })

// `/` focuses search from anywhere; while a query is active it becomes the
// topmost dismissible layer, so Esc clears it and restores the feed (design D4).
const { register, pushLayer } = useKeyboard()
register({
  id: 'focus-search',
  keys: '/',
  label: 'Search',
  group: 'Actions',
  run: () => searchEl.value?.focus()
})

let popLayer: (() => void) | null = null
watch(() => searchQuery.value.trim().length > 0, (active) => {
  if (active && !popLayer) {
    popLayer = pushLayer('search', () => {
      searchQuery.value = ''
      emit('search', '')
      searchEl.value?.blur()
    })
  } else if (!active && popLayer) {
    popLayer()
    popLayer = null
  }
})
</script>
