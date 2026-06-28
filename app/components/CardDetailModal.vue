<template>
  <Transition
    :css="false"
    @enter="onEnter"
    @leave="onLeave"
  >
    <div
      v-if="card"
      ref="backdropEl"
      class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-ink/30 backdrop-blur-[2px]"
      @click.self="requestClose"
    >
      <div
        ref="panelEl"
        :class="[panel(), 'w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-hard-lg']"
      >
        <div
          v-if="card.image_url"
          class="border-b-2 border-line"
        >
          <img
            :src="card.image_url"
            :alt="card.title ?? ''"
            class="w-full max-h-72 object-cover"
          >
        </div>

        <div class="p-5 space-y-4">
          <!-- Editable title -->
          <input
            v-model="title"
            class="w-full text-lg font-medium bg-transparent outline-none text-ink border-b-2 border-transparent focus:border-line pb-1"
            placeholder="Untitled"
            @blur="commit"
          >

          <!-- Meta -->
          <div class="flex items-center gap-2 text-xs text-faint">
            <span class="uppercase tracking-wider">{{ card.type }}</span>
            <a
              v-if="card.url"
              :href="card.url"
              target="_blank"
              class="text-t-article hover:underline truncate"
            >{{ card.url }}</a>
          </div>

          <!-- Tags (editable, comma-separated) -->
          <div>
            <label class="text-[10px] uppercase tracking-wider text-faint">Tags</label>
            <input
              v-model="tagInput"
              :class="[inputBox({ size: 'md' }), 'mt-1']"
              placeholder="comma, separated, tags"
              @blur="commit"
            >
          </div>

          <!-- Note (auto-save) -->
          <div>
            <label class="text-[10px] uppercase tracking-wider text-faint">Note</label>
            <textarea
              v-model="note"
              rows="3"
              :class="[inputBox({ size: 'md' }), 'mt-1 resize-none']"
              placeholder="Add a thought…"
              @blur="commit"
            />
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-2 pt-2">
            <button
              :class="actionButton({ variant: 'subtle', size: 'md' })"
              @click="$emit('archive', card.id)"
            >
              <UIcon
                name="i-ph-archive-light"
                class="w-3.5 h-3.5 mr-1"
              />Archive
            </button>
            <button
              :class="actionButton({ variant: 'danger', size: 'md' })"
              @click="$emit('delete', card.id)"
            >
              <UIcon
                name="i-ph-trash-light"
                class="w-3.5 h-3.5 mr-1"
              />Delete
            </button>
            <button
              class="ml-auto text-xs px-3 py-1.5 text-faint hover:text-ink transition-colors"
              @click="requestClose"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { createActor } from 'xstate'
import type { Card } from '~/types'
import { panel, inputBox, actionButton } from '~/design/variants'
import { modalMachine } from '~/machines/modalMachine'
import { resolveEngine } from '~/motion/engines'

const props = defineProps<{ card: Card | null }>()
const emit = defineEmits<{
  close: []
  archive: [id: string]
  delete: [id: string]
  update: [id: string, patch: { title?: string, tags?: string[], content?: string }]
}>()

const title = ref('')
const tagInput = ref('')
const note = ref('')

const backdropEl = ref<HTMLElement | null>(null)
const panelEl = ref<HTMLElement | null>(null)

let enterDone: (() => void) | null = null
let leaveDone: (() => void) | null = null

const { id: engineId } = useMotionEngine()
const eng = () => resolveEngine(engineId.value)

const actor = createActor(modalMachine.provide({
  actions: {
    animateOpen: () => {
      if (!backdropEl.value || !panelEl.value) return
      eng().modal(backdropEl.value, panelEl.value, true, () => {
        actor.send({ type: 'ANIMATION_END' })
        enterDone?.()
      })
    },
    animateClose: () => {
      if (!backdropEl.value || !panelEl.value) return
      eng().modal(backdropEl.value, panelEl.value, false, () => {
        actor.send({ type: 'ANIMATION_END' })
        leaveDone?.()
      })
    }
  }
}))

actor.start()

// Esc is owned by the global layer stack (design D4): while a card is open this
// modal is the topmost dismissible layer, so one Esc closes it and nothing else.
const { pushLayer } = useKeyboard()
let popLayer: (() => void) | null = null

onUnmounted(() => actor.stop())

watch(() => props.card, (c) => {
  if (c) {
    title.value = c.title ?? ''
    tagInput.value = (c.tags ?? []).join(', ')
    note.value = (c.metadata?.note as string) ?? c.content ?? ''
    popLayer = pushLayer('card-modal', requestClose)
  } else {
    popLayer?.()
    popLayer = null
  }
}, { immediate: true })

function commit() {
  if (!props.card) return
  const tags = tagInput.value.split(',').map(t => t.trim()).filter(Boolean)
  emit('update', props.card.id, { title: title.value, tags, content: note.value })
}

function onEnter(el: Element, done: () => void) {
  enterDone = done
  // Small nextTick to ensure refs are bound
  setTimeout(() => {
    actor.send({ type: 'OPEN', backdropElement: backdropEl.value as HTMLElement, panelElement: panelEl.value as HTMLElement })
  }, 0)
}

function onLeave(el: Element, done: () => void) {
  leaveDone = done
  actor.send({ type: 'CLOSE' })
}

function requestClose() {
  emit('close')
}
</script>
