<template>
  <div class="min-h-screen bg-neutral-50 dark:bg-neutral-950">
    <NavBar />

    <main class="pt-14 h-screen flex flex-col">
      <!-- Controls -->
      <div class="flex items-center gap-3 px-6 py-3 border-b border-neutral-100 dark:border-neutral-800">
        <h1 class="text-sm font-medium text-neutral-500">Knowledge Graph</h1>
        <div class="ml-auto flex items-center gap-1 bg-neutral-100 dark:bg-neutral-800 rounded-lg p-0.5">
          <button
            v-for="r in RENDERERS"
            :key="r.value"
            :class="[
              'text-xs px-3 py-1 rounded-md transition-colors',
              renderer === r.value ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm' : 'text-neutral-500',
            ]"
            @click="renderer = r.value"
          >
            {{ r.label }}
          </button>
        </div>
        <span v-if="data" class="text-xs text-neutral-400">
          {{ data.nodes.length }} cards · {{ data.edges.length }} links
        </span>
      </div>

      <!-- Stage -->
      <div ref="stageEl" class="relative flex-1 overflow-hidden">
        <ClientOnly>
          <template v-if="data && stageW > 0">
            <!-- Lazy* so each renderer's heavy lib (d3 / pixi.js / three.js)
                 is fetched only when that renderer is actually selected,
                 instead of bundling all three into the graph route. -->
            <LazyGraphCanvas2D
              v-if="renderer === 'canvas2d'"
              :data="data" :width="stageW" :height="stageH" @select="onSelect"
            />
            <LazyGraphWebGL
              v-else-if="renderer === 'webgl'"
              :data="data" :width="stageW" :height="stageH" @select="onSelect"
            />
            <LazyGraphThree
              v-else
              :data="data" :width="stageW" :height="stageH" @select="onSelect"
            />
          </template>
          <template #fallback>
            <div class="absolute inset-0 grid place-items-center text-neutral-400">
              <UIcon name="i-lucide-loader-2" class="w-5 h-5 animate-spin" />
            </div>
          </template>
        </ClientOnly>

        <!-- Legend -->
        <div v-if="data" class="absolute top-3 left-3 flex flex-wrap gap-2 max-w-xs">
          <span
            v-for="(count, type) in data.stats.byType"
            :key="type"
            class="flex items-center gap-1.5 text-[10px] px-2 py-1 rounded-full bg-white/80 dark:bg-neutral-900/80 backdrop-blur border border-neutral-100 dark:border-neutral-800"
          >
            <span class="w-2 h-2 rounded-full" :style="{ background: color(String(type)) }" />
            {{ type }} · {{ count }}
          </span>
        </div>

        <!-- Selected node -->
        <div
          v-if="selected"
          class="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-xl shadow-lg px-4 py-2.5 text-sm max-w-sm"
        >
          <p class="font-medium text-neutral-900 dark:text-white truncate">{{ selected.label }}</p>
          <p class="text-xs text-neutral-400">{{ selected.type }} · {{ selected.tags.slice(0, 4).join(', ') }}</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import type { GraphData, GraphNode } from '~/composables/useForceGraph'
import { typeColor } from '~/composables/useForceGraph'

useSeoMeta({ title: 'Graph — mymind' })

const RENDERERS = [
  { label: '2D Canvas', value: 'canvas2d' as const },
  { label: 'WebGL', value: 'webgl' as const },
  { label: '3D', value: 'three' as const },
]
type Renderer = typeof RENDERERS[number]['value']

const renderer = ref<Renderer>('canvas2d')
const selected = ref<GraphNode | null>(null)
const color = typeColor

const stageEl = ref<HTMLElement | null>(null)
const stageW = ref(0)
const stageH = ref(0)

const { data } = await useFetch<GraphData>('/api/graph')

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
