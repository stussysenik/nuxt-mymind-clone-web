<template>
  <div ref="hostEl" class="w-full h-full" />
</template>

<script setup lang="ts">
import { Application, Graphics, Container } from 'pixi.js'
import type { GraphData, GraphNode } from '~/composables/useForceGraph'
import { typeColor } from '~/composables/useForceGraph'

const props = defineProps<{ data: GraphData; width: number; height: number }>()
const emit = defineEmits<{ select: [node: GraphNode] }>()

const hostEl = ref<HTMLElement | null>(null)
const { start, stop } = useForceGraph(props.width, props.height)

let app: Application | null = null
let edgeG: Graphics | null = null
let nodeLayer: Container | null = null
let nodeGfx: Map<string, Graphics> = new Map()

function render() {
  if (!edgeG || !nodeLayer) return
  // edges
  edgeG.clear()
  for (const e of props.data.edges) {
    const s = e.source as GraphNode
    const t = e.target as GraphNode
    if (s.x == null || t.x == null) continue
    edgeG.moveTo(s.x, s.y!).lineTo(t.x, t.y!)
      .stroke({ width: 0.6, color: 0x94a3b8, alpha: Math.min(0.5, 0.12 * e.weight) })
  }
  // nodes
  for (const n of props.data.nodes) {
    if (n.x == null) continue
    const g = nodeGfx.get(n.id)
    if (g) { g.x = n.x; g.y = n.y! }
  }
}

onMounted(async () => {
  if (!hostEl.value) return
  app = new Application()
  await app.init({ width: props.width, height: props.height, backgroundAlpha: 0, antialias: true })
  hostEl.value.appendChild(app.canvas)

  edgeG = new Graphics()
  nodeLayer = new Container()
  app.stage.addChild(edgeG, nodeLayer)

  for (const n of props.data.nodes) {
    const g = new Graphics().circle(0, 0, n.size).fill(typeColor(n.type))
    g.eventMode = 'static'
    g.cursor = 'pointer'
    g.on('pointertap', () => emit('select', n))
    nodeGfx.set(n.id, g)
    nodeLayer.addChild(g)
  }

  start(props.data, render)
})

onUnmounted(() => {
  stop()
  app?.destroy(true)
  app = null
  nodeGfx.clear()
})
</script>
