<template>
  <span class="inline-flex items-center gap-0.5">
    <kbd
      v-for="(part, i) in parts"
      :key="i"
      class="inline-flex items-center justify-center min-w-[1.25rem] px-1 py-0.5 text-[10px] leading-none border border-line/40 bg-surface-2 text-muted"
    >{{ part }}</kbd>
  </span>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { keyHintParts } from '~/composables/useKeyboard'

// `keys` is always an action's canonical `keys` string — the registry is the
// single source of truth, so a hint can never drift from the binding that runs.
const props = defineProps<{ keys: string }>()

// Resolve the platform modifier (⌘ vs Ctrl) only after mount to avoid an SSR
// hydration mismatch on non-mac clients.
const parts = ref<string[]>([])
onMounted(() => { parts.value = keyHintParts(props.keys) })
</script>
