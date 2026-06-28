<template>
  <!-- One shared surface for the three non-content states, so every view speaks
       the same language: a quiet centered glyph + message, with the error state
       distinct from empty and offering a retry. Loading is announced to AT. -->
  <div
    class="flex flex-col items-center justify-center py-32 text-muted"
    :role="state === 'loading' ? 'status' : undefined"
    :aria-live="state === 'loading' ? 'polite' : undefined"
    :aria-busy="state === 'loading' ? 'true' : undefined"
  >
    <UIcon
      :name="icon"
      class="w-10 h-10 mb-3 opacity-40"
      :class="state === 'loading' ? 'animate-spin' : ''"
    />
    <p class="text-sm">{{ message }}</p>
    <button
      v-if="state === 'error'"
      :class="[actionButton({ variant: 'subtle', size: 'md' }), 'mt-4']"
      @click="$emit('retry')"
    >
      <UIcon name="i-ph-arrow-counter-clockwise-light" class="w-3.5 h-3.5 mr-1" />
      Try again
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { actionButton } from '~/design/variants'

const props = withDefaults(defineProps<{
  state: 'loading' | 'empty' | 'error'
  message?: string
  /** Override the default glyph for the empty state (e.g. brain vs archive). */
  emptyIcon?: string
}>(), {
  message: '',
  emptyIcon: 'i-ph-brain-light'
})

defineEmits<{ retry: [] }>()

const icon = computed(() => {
  if (props.state === 'loading') return 'i-ph-circle-notch-light'
  if (props.state === 'error') return 'i-ph-warning-circle-light'
  return props.emptyIcon
})
</script>
