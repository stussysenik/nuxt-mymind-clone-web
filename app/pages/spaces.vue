<template>
  <div class="min-h-screen bg-paper">
    <NavBar />

    <main class="pt-20 pb-32 px-4 md:px-6 max-w-screen-2xl mx-auto">
      <h1 class="text-sm font-medium text-muted mb-6">
        Spaces
      </h1>

      <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        <NuxtLink
          v-for="space in spaces"
          :key="space.id"
          :to="`/spaces/${space.id}`"
          :class="[panel(), 'p-4 transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hard']"
        >
          <p class="text-sm font-medium text-ink">
            {{ space.name }}
          </p>
          <p
            v-if="space.is_smart"
            class="text-[10px] text-faint mt-1"
          >
            Smart Space
          </p>
        </NuxtLink>

        <button
          class="rounded-none border-2 border-dashed border-line/40 bg-surface-2 p-4 text-left transition-colors hover:border-line"
          @click="createSpace"
        >
          <UIcon
            name="i-lucide-plus"
            class="w-4 h-4 text-faint mb-1"
          />
          <p class="text-sm text-faint">
            New Space
          </p>
        </button>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Space } from '~/types'
import { panel } from '~/design/variants'

useSeoMeta({ title: 'Spaces — mymind' })

const spaces = ref<Space[]>([])

onMounted(async () => {
  // TODO: wire up /api/spaces endpoint
})

function createSpace() {
  // TODO: open create space modal
}
</script>
