<template>
  <Transition name="step-fade">
    <div
      v-if="state !== 'idle'"
      ref="badgeEl"
      class="fixed bottom-24 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2.5 px-4 py-2.5 rounded-2xl shadow-xl border text-sm font-medium select-none"
      :class="shellClass"
    >
      <!-- Step glyph -->
      <span class="relative flex items-center justify-center w-4 h-4">
        <UIcon v-if="state === 'done'" name="i-lucide-check" class="w-4 h-4" />
        <UIcon v-else-if="state === 'error'" name="i-lucide-x" class="w-4 h-4" />
        <span v-else ref="spinnerEl" class="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent" />
      </span>

      <!-- Label -->
      <span>{{ label }}</span>

      <!-- Step-function progress bar -->
      <div
        v-if="state === 'working' || state === 'settling'"
        class="relative w-24 h-1 rounded-full overflow-hidden bg-current/15"
      >
        <div
          class="absolute inset-y-0 left-0 rounded-full bg-current"
          :style="{ width: `${Math.round(progress * 100)}%` }"
        />
      </div>

      <button
        v-if="state === 'error'"
        class="ml-1 opacity-70 hover:opacity-100"
        @click="$emit('dismiss')"
      >
        <UIcon name="i-lucide-x" class="w-3.5 h-3.5" />
      </button>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { gsap } from 'gsap'
import type { StepState } from '~/composables/useStepFeedback'

const props = defineProps<{
  state: StepState
  progress: number
  label?: string
  activeSubStep?: string | null
}>()

defineEmits<{ dismiss: [] }>()

const badgeEl = ref<HTMLElement | null>(null)
const spinnerEl = ref<HTMLElement | null>(null)
let spinTween: gsap.core.Tween | null = null

const LABELS: Record<StepState, string> = {
  idle: '',
  queued: 'Queued…',
  working: 'Working…',
  settling: 'Finishing…',
  done: 'Done',
  error: 'Failed',
}

const label = computed(() => props.label ?? props.activeSubStep ?? LABELS[props.state])

const shellClass = computed(() => {
  switch (props.state) {
    case 'done': return 'bg-emerald-500 text-white border-emerald-400'
    case 'error': return 'bg-red-500 text-white border-red-400'
    case 'settling': return 'bg-neutral-900 text-emerald-300 border-neutral-700 dark:bg-white dark:text-emerald-600'
    default: return 'bg-neutral-900 text-white border-neutral-700 dark:bg-white dark:text-neutral-900 dark:border-neutral-200'
  }
})

// GSAP: spinner loop while busy
watch(() => props.state, (s) => {
  spinTween?.kill()
  if ((s === 'queued' || s === 'working') && spinnerEl.value) {
    spinTween = gsap.to(spinnerEl.value, { rotation: 360, duration: 0.9, ease: 'none', repeat: -1 })
  }
  if (s === 'done' && badgeEl.value) {
    gsap.fromTo(badgeEl.value, { scale: 0.9 }, { scale: 1, duration: 0.25, ease: 'back.out(2)' })
  }
  if (s === 'error' && badgeEl.value) {
    gsap.fromTo(badgeEl.value, { x: 0 }, { x: 0, duration: 0.4, ease: 'elastic.out(1,0.4)', keyframes: { x: [0, -6, 6, -4, 4, 0] } })
  }
}, { flush: 'post' })

onUnmounted(() => spinTween?.kill())
</script>

<style scoped>
.step-fade-enter-active,
.step-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.step-fade-enter-from,
.step-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}
</style>
