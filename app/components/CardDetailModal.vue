<template>
  <Transition name="modal-fade">
    <div
      v-if="card"
      class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
      @click.self="$emit('close')"
    >
      <div class="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-white dark:bg-neutral-900 rounded-2xl border border-neutral-100 dark:border-neutral-800 shadow-2xl">
        <img v-if="card.image_url" :src="card.image_url" :alt="card.title ?? ''" class="w-full max-h-72 object-cover rounded-t-2xl">

        <div class="p-5 space-y-4">
          <!-- Editable title -->
          <input
            v-model="title"
            class="w-full text-lg font-medium bg-transparent outline-none text-neutral-900 dark:text-white border-b border-transparent focus:border-neutral-300 dark:focus:border-neutral-600 pb-1"
            placeholder="Untitled"
            @blur="commit"
          >

          <!-- Meta -->
          <div class="flex items-center gap-2 text-xs text-neutral-400">
            <span class="uppercase tracking-wide">{{ card.type }}</span>
            <a v-if="card.url" :href="card.url" target="_blank" class="text-blue-500 hover:underline truncate">{{ card.url }}</a>
          </div>

          <!-- Tags (editable, comma-separated) -->
          <div>
            <label class="text-[10px] uppercase tracking-wide text-neutral-400">Tags</label>
            <input
              v-model="tagInput"
              class="mt-1 w-full text-sm bg-neutral-50 dark:bg-neutral-800 rounded-lg px-3 py-2 outline-none focus:ring-2 ring-neutral-200 dark:ring-neutral-700"
              placeholder="comma, separated, tags"
              @blur="commit"
            >
          </div>

          <!-- Note (auto-save) -->
          <div>
            <label class="text-[10px] uppercase tracking-wide text-neutral-400">Note</label>
            <textarea
              v-model="note"
              rows="3"
              class="mt-1 w-full text-sm bg-neutral-50 dark:bg-neutral-800 rounded-lg px-3 py-2 outline-none focus:ring-2 ring-neutral-200 dark:ring-neutral-700 resize-none"
              placeholder="Add a thought…"
              @blur="commit"
            />
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-2 pt-2">
            <button class="text-xs px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 hover:bg-neutral-200" @click="$emit('archive', card.id)">
              <UIcon name="i-lucide-archive" class="w-3.5 h-3.5 inline mr-1" />Archive
            </button>
            <button class="text-xs px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-950 text-red-500 hover:bg-red-100" @click="$emit('delete', card.id)">
              <UIcon name="i-lucide-trash-2" class="w-3.5 h-3.5 inline mr-1" />Delete
            </button>
            <button class="ml-auto text-xs px-3 py-1.5 rounded-lg text-neutral-400 hover:text-neutral-600" @click="$emit('close')">Close</button>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import type { Card } from '~/types'

const props = defineProps<{ card: Card | null }>()
const emit = defineEmits<{
  close: []
  archive: [id: string]
  delete: [id: string]
  update: [id: string, patch: { title?: string; tags?: string[]; content?: string }]
}>()

const title = ref('')
const tagInput = ref('')
const note = ref('')

watch(() => props.card, (c) => {
  if (c) {
    title.value = c.title ?? ''
    tagInput.value = (c.tags ?? []).join(', ')
    note.value = (c.metadata?.note as string) ?? c.content ?? ''
  }
}, { immediate: true })

function commit() {
  if (!props.card) return
  const tags = tagInput.value.split(',').map(t => t.trim()).filter(Boolean)
  emit('update', props.card.id, { title: title.value, tags, content: note.value })
}
</script>

<style scoped>
.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.2s ease; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; }
</style>
