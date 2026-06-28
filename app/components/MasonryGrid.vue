<template>
  <div
    ref="gridEl"
    class="masonry-grid"
    :style="gridStyle"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
// Pure-CSS masonry. The column count is driven by container queries on the grid's
// own inline-size — NOT the viewport — so the feed reflows correctly inside any
// shell (full-bleed, split-pane, sidebar) without a JS resize listener. The
// `columns` prop is an explicit override; 0 (default) means "let the container
// queries decide". Breakpoints live in the scoped <style> below.
const props = withDefaults(defineProps<{
  columns?: number
  gap?: number
}>(), {
  columns: 0,
  gap: 12
})

const gridStyle = computed(() => ({
  '--masonry-gap': `${props.gap}px`,
  ...(props.columns ? { columnCount: props.columns } : {})
}))
</script>

<style scoped>
.masonry-grid {
  /* Establish a query container so the @container rules below resolve against
     the grid's measured width, independent of the viewport. */
  container-type: inline-size;
  column-gap: var(--masonry-gap);
  /* Fallback for the no-override path before any @container rule matches. */
  column-count: 2;
}

.masonry-grid > :deep(*) {
  break-inside: avoid;
  margin-bottom: var(--masonry-gap);
}

/* Designer-tuned column ramp — measured in container width, not screen width.
   Capped at FOUR columns: inside the editorial measure (~1100px) a denser grid
   makes cards too small to read, so the feed reflows 4 → 3 → 2 and stops there.
   Each step earns a column at a comfortable ~16rem min card width. */
@container (min-width: 34rem) { .masonry-grid { column-count: 3; } }
@container (min-width: 52rem) { .masonry-grid { column-count: 4; } }
/* An explicit `columns` prop sets inline column-count, which wins over the ramp
   above (inline styles outrank stylesheet rules) — no extra guard needed. */
</style>
