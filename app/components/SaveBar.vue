<template>
  <div class="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-xl px-4">
    <form
      class="flex items-center gap-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-2xl shadow-xl px-4 py-3"
      @submit.prevent="handleSave"
    >
      <UIcon name="i-lucide-plus" class="w-4 h-4 text-neutral-400 shrink-0" />
      <input
        v-model="input"
        type="text"
        placeholder="Paste a URL or type a note…"
        class="flex-1 bg-transparent text-sm outline-none placeholder:text-neutral-400 dark:text-white"
        :disabled="saving"
      >
      <button
        type="submit"
        :disabled="!input.trim() || saving"
        class="shrink-0 text-xs font-medium text-white bg-neutral-900 dark:bg-white dark:text-neutral-900 px-3 py-1.5 rounded-xl disabled:opacity-40 transition-opacity"
      >
        {{ saving ? 'Saving…' : 'Save' }}
      </button>
    </form>
  </div>
</template>

<script setup lang="ts">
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
