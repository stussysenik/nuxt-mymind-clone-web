<template>
  <div ref="gridEl" class="masonry-grid" :style="gridStyle">
    <slot />
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  columns?: number
  gap?: number
}>(), {
  columns: 0,
  gap: 12,
})

const gridEl = ref<HTMLElement | null>(null)

const colCount = ref(props.columns || 4)

function updateColumns() {
  if (props.columns) return
  const w = window.innerWidth
  if (w < 640) colCount.value = 2
  else if (w < 1024) colCount.value = 3
  else if (w < 1440) colCount.value = 4
  else colCount.value = 5
}

const gridStyle = computed(() => ({
  columnCount: colCount.value,
  columnGap: `${props.gap}px`,
}))

onMounted(() => {
  updateColumns()
  window.addEventListener('resize', updateColumns)
})

onUnmounted(() => {
  window.removeEventListener('resize', updateColumns)
})
</script>

<style>
.masonry-grid > * {
  break-inside: avoid;
  margin-bottom: v-bind('`${gap}px`');
}
</style>
