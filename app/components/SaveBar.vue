<template>
  <div class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4">
    <form
      :class="[panel(), 'flex items-center gap-2 px-3 py-2 shadow-hard']"
      @submit.prevent="handleSave"
    >
      <UIcon name="i-ph-plus-light" class="w-4 h-4 text-faint shrink-0" />
      <input
        v-model="input"
        type="text"
        placeholder="Paste a URL or type a note…"
        aria-label="Save a URL or note"
        class="flex-1 bg-transparent text-sm outline-none placeholder:text-faint text-ink"
        :disabled="saving"
      >
      <button
        type="submit"
        :disabled="!input.trim() || saving"
        :class="actionButton({ variant: 'solid', size: 'md' })"
      >
        {{ saving ? 'Saving…' : 'Save' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
import { panel, actionButton } from '~/design/variants'

const emit = defineEmits<{
  saved: [id: string]
}>()

const { saveCard } = useCards()
const input = ref('')
const saving = ref(false)

async function handleSave() {
  const val = input.value.trim()
  if (!val) return
  saving.value = true

  const isUrl = val.startsWith('http://') || val.startsWith('https://')
  const id = await saveCard(isUrl ? { url: val } : { text: val, type: 'note' })
  if (id) {
    input.value = ''
    emit('saved', id)
  }

  saving.value = false
}
</script>
