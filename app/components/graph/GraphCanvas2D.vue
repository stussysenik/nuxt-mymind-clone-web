<template>
  <canvas
    ref="canvasEl"
    class="w-full h-full block cursor-grab active:cursor-grabbing"
    @click="onClick"
  />
</template>

<script setup lang="ts">
import type { GraphData, GraphNode } from '~/composables/useForceGraph'
import { typeColor } from '~/composables/useForceGraph'

const props = defineProps<{ data: GraphData; width: number; height: number }>()
const emit = defineEmits<{ select: [node: GraphNode] }>()

const canvasEl = ref<HTMLCanvasElement | null>(null)
const { start, stop } = useForceGraph(props.width, props.height)

function draw() {
  const cv = canvasEl.value
  if (!cv) return
  const ctx = cv.getContext('2d')
  if (!ctx) return
  const dpr = window.devicePixelRatio || 1
  cv.width = props.width * dpr
  cv.height = props.height * dpr
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, props.width, props.height)

  // edges
  ctx.lineWidth = 0.6
  for (const e of props.data.edges) {
    const s = e.source as GraphNode
    const t = e.target as GraphNode
    if (s.x == null || t.x == null) continue
    ctx.strokeStyle = `rgba(148,163,184,${Math.min(0.5, 0.12 * e.weight)})`
    ctx.beginPath()
    ctx.moveTo(s.x, s.y!)
    ctx.lineTo(t.x, t.y!)
    ctx.stroke()
  }

  // nodes
  for (const n of props.data.nodes) {
    if (n.x == null) continue
    ctx.beginPath()
    ctx.arc(n.x, n.y!, n.size, 0, Math.PI * 2)
    ctx.fillStyle = typeColor(n.type)
    ctx.fill()
  }
}

function onClick(ev: MouseEvent) {
  const cv = canvasEl.value
  if (!cv) return
  const rect = cv.getBoundingClientRect()
  const x = ev.clientX - rect.left
  const y = ev.clientY - rect.top
  let hit: GraphNode | null = null
  for (const n of props.data.nodes) {
    if (n.x == null) continue
    const dx = n.x - x
    const dy = n.y! - y
    if (dx * dx + dy * dy <= (n.size + 4) ** 2) { hit = n; break }
  }
  if (hit) emit('select', hit)
}

onMounted(() => start(props.data, draw))
onUnmounted(() => stop())
watch(() => props.data, () => start(props.data, draw))
</script>
