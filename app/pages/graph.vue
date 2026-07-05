<template>
  <div class="min-h-screen bg-paper">
    <NavBar />

    <main id="main" class="pt-14 h-screen flex flex-col editorial-shell">
      <!-- Controls -->
      <div class="flex items-center gap-3 px-6 py-3 border-b-2 border-line">
        <h1 class="text-sm font-medium text-muted">
          Knowledge Graph
        </h1>
        <div class="ml-auto flex items-center gap-1 border-2 border-line bg-surface-2 p-0.5">
          <button
            v-for="r in RENDERERS"
            :key="r.value"
            :class="[
              'text-xs px-3 py-1 transition-colors',
              renderer === r.value ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
            ]"
            @click="renderer = r.value"
          >
            {{ r.label }}
          </button>
        </div>
        <span
          v-if="data"
          class="text-xs text-faint"
        >
          {{ data.nodes.length }} cards · {{ data.edges.length }} links
        </span>
      </div>

      <!-- Stage -->
      <div
        ref="stageEl"
        class="relative flex-1 overflow-hidden"
      >
        <ClientOnly>
          <template v-if="data && stageW > 0">
            <!-- Lazy* so each renderer's heavy lib (d3 / pixi.js / three.js)
                 is fetched only when that renderer is actually selected,
                 instead of bundling all three into the graph route. -->
            <LazyGraphCanvas2D
              v-if="renderer === 'canvas2d'"
              :data="data"
              :width="stageW"
              :height="stageH"
              @select="onSelect"
            />
            <LazyGraphWebGL
              v-else-if="renderer === 'webgl'"
              :data="data"
              :width="stageW"
              :height="stageH"
              @select="onSelect"
            />
            <LazyGraphThree
              v-else
              :data="data"
              :width="stageW"
              :height="stageH"
              @select="onSelect"
            />
          </template>
          <template #fallback>
            <div class="absolute inset-0 grid place-items-center text-muted">
              <UIcon
                name="i-ph-circle-notch-light"
                class="w-5 h-5 animate-spin"
              />
            </div>
          </template>
        </ClientOnly>

        <!-- Legend -->
        <div
          v-if="data"
          class="absolute top-3 left-3 flex flex-wrap gap-2 max-w-xs"
        >
          <span
            v-for="(count, type) in data.stats.byType"
            :key="type"
            class="flex items-center gap-1.5 text-[10px] px-2 py-1 bg-surface/80 backdrop-blur border-2 border-line"
          >
            <span
              class="w-2 h-2"
              :style="{ background: color(String(type)) }"
            />
            {{ type }} · {{ count }}
          </span>
        </div>

        <!-- Selected node -->
        <div
          v-if="selected"
          class="absolute bottom-4 left-1/2 -translate-x-1/2 bg-surface border-2 border-line shadow-hard px-4 py-2.5 text-sm max-w-sm"
        >
          <p class="font-medium text-ink truncate">
            {{ selected.label }}
          </p>
          <p class="text-xs text-faint">
            {{ selected.type }} · {{ selected.tags.slice(0, 4).join(', ') }}
          </p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { GraphNode } from '~/composables/useForceGraph'
import { typeColor, buildGraphData } from '~/composables/useForceGraph'
import { toLocalCard } from '~/lib/api'

useSeoMeta({ title: 'Graph — mymind' })

const RENDERERS = [
  { label: '2D Canvas', value: 'canvas2d' as const },
  { label: 'WebGL', value: 'webgl' as const },
  { label: '3D', value: 'three' as const }
]
type Renderer = typeof RENDERERS[number]['value']

const renderer = ref<Renderer>('canvas2d')
const selected = ref<GraphNode | null>(null)
const color = typeColor

const stageEl = ref<HTMLElement | null>(null)
const stageW = ref(0)
const stageH = ref(0)

// Thin-client graph: pull the active cards from the shared API and derive the
// tag-overlap graph on the client (buildGraphData). useAsyncData keeps it
// SSR-safe and dedup'd across the page.
const api = useMymindApi()
const { data } = await useAsyncData('graph', async () => {
  const { data: res } = await api.v1.cards.get({ query: { view: 'active', limit: 500 } })
  return buildGraphData((res?.cards ?? []).map(toLocalCard))
})

function onSelect(node: GraphNode) {
  selected.value = node
}

function measure() {
  if (stageEl.value) {
    stageW.value = stageEl.value.clientWidth
    stageH.value = stageEl.value.clientHeight
  }
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})
onUnmounted(() => window.removeEventListener('resize', measure))
</script>
