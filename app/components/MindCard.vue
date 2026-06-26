<template>
  <div
    class="group relative bg-white dark:bg-neutral-900 rounded-xl overflow-hidden cursor-pointer hover:shadow-lg transition-shadow duration-150 border border-neutral-100 dark:border-neutral-800"
    @click="emit('open', card)"
  >
    <!-- Image -->
    <img
      v-if="card.image_url"
      :src="card.image_url"
      :alt="card.title ?? ''"
      class="w-full object-cover"
      loading="lazy"
    >

    <!-- Body -->
    <div class="p-3">
      <!-- Type badge -->
      <span class="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-neutral-400 mb-1.5">
        <UIcon :name="typeIcon" class="w-3 h-3" />
        {{ card.type }}
      </span>

      <p v-if="card.title" class="text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-3 leading-snug">
        {{ card.title }}
      </p>

      <p v-if="card.content && !card.image_url" class="mt-1 text-xs text-neutral-500 dark:text-neutral-400 line-clamp-4">
        {{ card.content }}
      </p>

      <!-- Tags -->
      <div v-if="card.tags.length" class="mt-2 flex flex-wrap gap-1">
        <span
          v-for="tag in card.tags.slice(0, 4)"
          :key="tag"
          class="text-[10px] px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 text-neutral-500 rounded-full"
        >
          {{ tag }}
        </span>
      </div>
    </div>

    <!-- Hover actions -->
    <div class="absolute top-2 right-2 hidden group-hover:flex gap-1">
      <button
        class="p-1.5 bg-white dark:bg-neutral-800 rounded-lg shadow text-neutral-500 hover:text-red-500 transition-colors"
        @click.stop="emit('delete', card.id)"
      >
        <UIcon name="i-lucide-trash-2" class="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Card } from '~/types'

const props = defineProps<{ card: Card }>()
const emit = defineEmits<{
  open: [card: Card]
  delete: [id: string]
}>()

const TYPE_ICONS: Record<string, string> = {
  article: 'i-lucide-file-text',
  image: 'i-lucide-image',
  note: 'i-lucide-sticky-note',
  product: 'i-lucide-shopping-bag',
  book: 'i-lucide-book-open',
  video: 'i-lucide-play-circle',
  social: 'i-lucide-at-sign',
  movie: 'i-lucide-film',
  audio: 'i-lucide-music',
}

const typeIcon = computed(() => TYPE_ICONS[props.card.type] ?? 'i-lucide-file')
</script>
