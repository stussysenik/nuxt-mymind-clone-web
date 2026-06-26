<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <NavBar />

    <main class="pt-14 h-screen flex flex-col items-center justify-center px-4">
      <div v-if="current" class="w-full max-w-md">
        <Transition name="serendip" mode="out-in">
          <div :key="current.id" class="bg-white dark:bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-100 dark:border-neutral-800 shadow-xl">
            <img v-if="current.image_url" :src="current.image_url" :alt="current.title ?? ''" class="w-full max-h-80 object-cover">
            <div class="p-6">
              <span class="text-[10px] uppercase tracking-wide text-neutral-400">{{ current.type }}</span>
              <p v-if="current.title" class="mt-1 text-lg font-medium text-neutral-900 dark:text-white">{{ current.title }}</p>
              <p v-if="current.content" class="mt-2 text-sm text-neutral-500 line-clamp-5">{{ current.content }}</p>
              <div v-if="current.tags.length" class="mt-3 flex flex-wrap gap-1">
                <span v-for="t in current.tags.slice(0, 6)" :key="t" class="text-[10px] px-1.5 py-0.5 bg-neutral-100 dark:bg-neutral-800 rounded-full text-neutral-500">{{ t }}</span>
              </div>
            </div>
          </div>
        </Transition>

        <div class="mt-6 flex items-center justify-center gap-3">
          <button class="p-3 rounded-full bg-white dark:bg-neutral-800 shadow hover:scale-105 transition-transform" @click="prev">
            <UIcon name="i-lucide-arrow-left" class="w-4 h-4" />
          </button>
          <button class="px-5 py-3 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-sm font-medium hover:scale-105 transition-transform" @click="shuffle">
            <UIcon name="i-lucide-shuffle" class="w-4 h-4 inline mr-1" /> Shuffle
          </button>
          <button class="p-3 rounded-full bg-white dark:bg-neutral-800 shadow hover:scale-105 transition-transform" @click="next">
            <UIcon name="i-lucide-arrow-right" class="w-4 h-4" />
          </button>
        </div>
        <p class="mt-4 text-center text-[11px] text-neutral-400">← / → to navigate · space to shuffle</p>
      </div>

      <div v-else class="text-neutral-400 text-sm">Nothing to resurface yet.</div>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { Card } from '~/types'

useSeoMeta({ title: 'Serendipity — mymind' })

const { cards, fetchCards } = useCards()
await fetchCards()

const order = ref<number[]>([])
const pos = ref(0)

function reshuffle() {
  const n = cards.value.length
  order.value = Array.from({ length: n }, (_, i) => i)
  // Fisher–Yates without Math.random seed dependence on SSR: shuffle client-side
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order.value[i], order.value[j]] = [order.value[j]!, order.value[i]!]
  }
  pos.value = 0
}

const current = computed<Card | null>(() => {
  if (!cards.value.length) return null
  const idx = order.value[pos.value] ?? 0
  return cards.value[idx] ?? null
})

function next() { if (cards.value.length) pos.value = (pos.value + 1) % cards.value.length }
function prev() { if (cards.value.length) pos.value = (pos.value - 1 + cards.value.length) % cards.value.length }
function shuffle() { reshuffle() }

function onKey(e: KeyboardEvent) {
  if (e.key === 'ArrowRight') next()
  else if (e.key === 'ArrowLeft') prev()
  else if (e.key === ' ') { e.preventDefault(); shuffle() }
}

onMounted(() => {
  reshuffle()
  window.addEventListener('keydown', onKey)
})
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.serendip-enter-active, .serendip-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.serendip-enter-from { opacity: 0; transform: scale(0.96) translateY(8px); }
.serendip-leave-to { opacity: 0; transform: scale(0.98); }
</style>
