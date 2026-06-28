<template>
  <div class="flex items-center gap-1.5">
    <!-- One-click preset seeds -->
    <button
      v-for="p in THEME_PRESETS"
      :key="p.seed"
      :class="[
        'h-5 w-5 rounded-none border-2 transition-transform hover:-translate-y-0.5',
        seed === p.seed ? 'border-ink' : 'border-line/40'
      ]"
      :style="{ background: p.seed }"
      :title="p.name"
      :aria-label="`Theme: ${p.name}`"
      :aria-pressed="seed === p.seed"
      @click="seed = p.seed"
    />

    <!-- Free pick: any colour → full derived palette -->
    <label
      class="relative h-5 w-5 rounded-none border-2 border-line cursor-pointer grid place-items-center overflow-hidden"
      title="Pick any colour"
    >
      <span
        class="absolute inset-0"
        :style="{ background: seed }"
      />
      <UIcon
        name="i-ph-eyedropper-light"
        class="relative w-3 h-3 mix-blend-difference text-white"
      />
      <input
        type="color"
        :value="seed"
        class="absolute inset-0 opacity-0 cursor-pointer"
        aria-label="Pick a custom theme colour"
        @input="onPick"
      >
    </label>
  </div>
</template>

<script setup lang="ts">
import { THEME_PRESETS } from '~/design/palette'

const { seed } = useTheme()

function onPick(e: Event) {
  seed.value = (e.target as HTMLInputElement).value
}
</script>
