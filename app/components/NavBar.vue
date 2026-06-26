<template>
  <header class="fixed top-0 inset-x-0 z-40 h-14 flex items-center px-6 bg-white/80 dark:bg-neutral-950/80 backdrop-blur border-b border-neutral-100 dark:border-neutral-800">
    <NuxtLink to="/" class="text-sm font-semibold tracking-tight text-neutral-900 dark:text-white mr-8">
      mymind
    </NuxtLink>

    <!-- Search -->
    <div class="flex-1 max-w-sm relative">
      <UIcon name="i-lucide-search" class="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
      <input
        v-model="searchQuery"
        type="search"
        placeholder="Search your mind…"
        class="w-full pl-9 pr-3 py-1.5 text-sm bg-neutral-100 dark:bg-neutral-800 rounded-xl outline-none focus:ring-2 ring-neutral-300 dark:ring-neutral-600 placeholder:text-neutral-400"
        @input="onSearch"
      >
    </div>

    <nav class="ml-auto flex items-center gap-1 text-neutral-500">
      <NuxtLink to="/spaces" class="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <UIcon name="i-lucide-layout-grid" class="w-4 h-4" />
      </NuxtLink>
      <NuxtLink to="/graph" class="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <UIcon name="i-lucide-share-2" class="w-4 h-4" />
      </NuxtLink>
      <NuxtLink to="/serendipity" class="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <UIcon name="i-lucide-shuffle" class="w-4 h-4" />
      </NuxtLink>
      <NuxtLink to="/trash" class="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <UIcon name="i-lucide-trash-2" class="w-4 h-4" />
      </NuxtLink>
      <NuxtLink to="/settings" class="p-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors">
        <UIcon name="i-lucide-settings" class="w-4 h-4" />
      </NuxtLink>
    </nav>
  </header>
</template>

<script setup lang="ts">
const emit = defineEmits<{
  search: [query: string]
}>()

const searchQuery = ref('')

function onSearch() {
  emit('search', searchQuery.value)
}
</script>
