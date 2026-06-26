<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <NavBar />

    <main class="pt-20 pb-32 px-4 md:px-6 max-w-screen-2xl mx-auto">
      <h1 class="text-sm font-medium text-neutral-500 mb-6">
        Spaces
      </h1>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        <NuxtLink
          v-for="space in spaces"
          :key="space.id"
          :to="`/spaces/${space.id}`"
          class="bg-white dark:bg-neutral-900 rounded-xl p-4 border border-neutral-100 dark:border-neutral-800 hover:shadow-md transition-shadow"
        >
          <p class="text-sm font-medium text-neutral-900 dark:text-white">
            {{ space.name }}
          </p>
          <p v-if="space.is_smart" class="text-[10px] text-neutral-400 mt-1">
            Smart Space
          </p>
        </NuxtLink>

        <button
          class="bg-neutral-100 dark:bg-neutral-800 rounded-xl p-4 border border-dashed border-neutral-200 dark:border-neutral-700 hover:border-neutral-400 transition-colors text-left"
          @click="createSpace"
        >
          <UIcon name="i-lucide-plus" class="w-4 h-4 text-neutral-400 mb-1" />
          <p class="text-sm text-neutral-400">
            New Space
          </p>
        </button>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Space } from '~/types'

useSeoMeta({ title: 'Spaces — mymind' })

const spaces = ref<Space[]>([])

onMounted(async () => {
  // TODO: wire up /api/spaces endpoint
})

function createSpace() {
  // TODO: open create space modal
}
</script>
