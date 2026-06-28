<template>
  <div
    ref="cardEl"
    :class="[cardSurface(), 'mind-card']"
    @mouseenter="onHoverIn"
    @mouseleave="onHoverOut"
    @click="emit('open', card)"
  >
    <!-- Image -->
    <div
      v-if="card.image_url"
      class="border-b-2 border-line"
    >
      <img
        :src="card.image_url"
        :alt="card.title ?? ''"
        class="w-full object-cover"
        loading="lazy"
      >
    </div>

    <!-- Body -->
    <div class="p-3 mind-card__body">
      <!-- Type badge -->
      <span :class="cardBadge({ type: card.type as CardType })">
        <UIcon
          :name="typeIcon"
          class="w-3 h-3"
        />
        {{ card.type }}
      </span>

      <p
        v-if="card.title"
        class="mind-card__title text-sm font-medium text-ink line-clamp-3 leading-snug"
      >
        {{ card.title }}
      </p>

      <p
        v-if="card.content && !card.image_url"
        class="mt-1 text-xs text-muted line-clamp-4"
      >
        {{ card.content }}
      </p>

      <!-- Tags -->
      <div
        v-if="card.tags.length"
        class="mt-2 flex flex-wrap gap-1"
      >
        <span
          v-for="tag in card.tags.slice(0, 4)"
          :key="tag"
          :class="cardTag()"
        >
          {{ tag }}
        </span>
      </div>
    </div>

    <!-- Hover actions -->
    <div
      ref="actionsEl"
      class="absolute top-2 right-2 flex gap-1 opacity-0 pointer-events-none"
    >
      <button
        class="p-1.5 rounded-none border-2 border-line bg-surface text-muted hover:bg-accent hover:text-paper transition-colors"
        aria-label="Delete card"
        @click.stop="onDelete"
      >
        <UIcon
          name="i-ph-trash-light"
          class="w-3.5 h-3.5"
        />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { createActor } from 'xstate'
import type { Card } from '~/types'
import type { CardType } from '~/design/tokens'
import { cardTypeIcon } from '~/design/tokens'
import { cardSurface, cardBadge, cardTag } from '~/design/variants'
import { cardMachine } from '~/machines/cardMachine'
import { resolveEngine } from '~/motion/engines'

const props = defineProps<{ card: Card, index?: number }>()
const emit = defineEmits<{
  open: [card: Card]
  delete: [id: string]
}>()

const typeIcon = computed(() => cardTypeIcon(props.card.type))

const cardEl = ref<HTMLElement | null>(null)
const actionsEl = ref<HTMLElement | null>(null)

// The active engine is read fresh at each gesture, so a ⌘K switch applies on the
// next interaction. The animations themselves live in the engine implementations.
const { id: engineId } = useMotionEngine()
const eng = () => resolveEngine(engineId.value)

const actor = createActor(cardMachine.provide({
  actions: {
    animateEnter: () => {
      if (!cardEl.value) return
      eng().cardEnter(cardEl.value, props.index ?? 0, () => actor.send({ type: 'ANIMATION_END' }))
    },
    animateHoverIn: () => {
      if (!cardEl.value || !actionsEl.value) return
      eng().cardHover(cardEl.value, actionsEl.value, true)
    },
    animateHoverOut: () => {
      if (!cardEl.value || !actionsEl.value) return
      eng().cardHover(cardEl.value, actionsEl.value, false)
    },
    animateLeave: () => {
      if (!cardEl.value) return
      eng().cardLeave(cardEl.value, () => {
        actor.send({ type: 'ANIMATION_END' })
        emit('delete', props.card.id)
      })
    }
  }
}))

actor.start()

// Re-run the entrance with the newly-chosen engine so switching in ⌘K is
// instantly visible across the whole grid — the "feel the difference" payoff.
watch(engineId, () => {
  if (cardEl.value) eng().cardEnter(cardEl.value, props.index ?? 0)
})

onMounted(() => {
  if (cardEl.value) {
    actor.send({ type: 'MOUNT', element: cardEl.value })
  }
})

onUnmounted(() => {
  actor.stop()
})

function onHoverIn() {
  actor.send({ type: 'HOVER_IN' })
}

function onHoverOut() {
  actor.send({ type: 'HOVER_OUT' })
}

function onDelete() {
  actor.send({ type: 'LEAVE' })
}
</script>

<style scoped>
/* The card is its own query container, so its internals respond to the card's
   measured width — which changes as the masonry column count does — not the
   viewport. Wider cards (fewer columns) earn roomier padding and a larger title. */
.mind-card { container-type: inline-size; }

@container (min-width: 17rem) {
  .mind-card__body { padding: 1rem; }
  .mind-card__title { font-size: 0.9rem; line-height: 1.3; }
}
</style>
