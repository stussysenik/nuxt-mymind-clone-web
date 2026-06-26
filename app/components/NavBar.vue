<template>
  <header class="fixed top-0 inset-x-0 z-40 h-14 flex items-center px-4 md:px-6 bg-surface border-b-2 border-line">
    <NuxtLink to="/" class="text-sm font-semibold tracking-tight text-ink mr-6 lowercase">
      ▦ mymind
    </NuxtLink>

    <!-- Search -->
    <div class="flex-1 max-w-sm relative">
      <UIcon name="i-lucide-search" class="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-faint" />
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Search your mind…"
        :class="[inputBox({ size: 'sm' }), 'pl-8']"
        @input="onSearch"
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
import { inputBox, iconButton } from '~/design/variants'

const emit = defineEmits<{
  search: [query: string]
}>()

// Order mirrors the canonical Next.js variant: primary tabs
// (Everything → Spaces → Serendipity → Graph) then secondary
// (Archive → Trash → Settings).
const LINKS = [
  { to: '/', icon: 'i-lucide-layout-grid', label: 'Everything' },
  { to: '/spaces', icon: 'i-lucide-sparkles', label: 'Spaces' },
  { to: '/serendipity', icon: 'i-lucide-shuffle', label: 'Serendipity' },
  { to: '/graph', icon: 'i-lucide-network', label: 'Knowledge graph' },
  { to: '/archive', icon: 'i-lucide-archive', label: 'Archive' },
  { to: '/trash', icon: 'i-lucide-trash-2', label: 'Trash' },
  { to: '/settings', icon: 'i-lucide-settings', label: 'Settings' }
]

const searchQuery = ref('')

function onSearch() {
  emit('search', searchQuery.value)
}
</script>
