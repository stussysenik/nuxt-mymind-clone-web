<template>
  <Teleport to="body">
    <Transition name="cmdk">
      <div
        v-if="open"
        class="fixed inset-0 z-[80] flex items-start justify-center pt-[18vh] px-4 bg-ink/30 backdrop-blur-[2px]"
        @click.self="open = false"
      >
        <div
          :class="[panel(), 'w-full max-w-md shadow-hard-lg']"
          role="dialog"
          aria-label="Motion engine switcher"
        >
          <div class="flex items-center gap-2 px-4 py-3 border-b-2 border-line">
            <UIcon
              name="i-lucide-sparkles"
              class="w-4 h-4 text-faint"
            />
            <span class="text-xs uppercase tracking-wider text-faint">Animation engine</span>
            <kbd class="ml-auto text-[10px] px-1.5 py-0.5 border border-line/40 text-faint">esc</kbd>
          </div>

          <ul class="p-1.5">
            <li
              v-for="(e, i) in ENGINE_META"
              :key="e.id"
            >
              <button
                :class="[
                  'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors',
                  i === cursor ? 'bg-ink text-paper' : 'hover:bg-surface-2'
                ]"
                @click="choose(e.id)"
                @mouseenter="cursor = i"
              >
                <span
                  class="grid place-items-center w-6 h-6 shrink-0 border-2"
                  :class="i === cursor ? 'border-paper' : 'border-line'"
                >
                  <UIcon
                    v-if="id === e.id"
                    name="i-lucide-check"
                    class="w-3.5 h-3.5"
                  />
                </span>
                <span class="min-w-0">
                  <span class="block text-sm font-medium">{{ e.label }}</span>
                  <span
                    class="block text-xs truncate"
                    :class="i === cursor ? 'text-paper/70' : 'text-muted'"
                  >{{ e.blurb }}</span>
                </span>
              </button>
            </li>
          </ul>

          <p class="px-4 py-2 border-t-2 border-line text-[10px] text-faint">
            ↑↓ to move · ↵ to apply · cards re-animate so you feel the difference
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { panel } from '~/design/variants'
import { ENGINE_META, type EngineId } from '~/motion/engines'

// Shared open state so a button anywhere (e.g. the front-page hint) can toggle
// the same palette the ⌘K shortcut controls.
const open = useState('cmdk-open', () => false)
const { id } = useMotionEngine()

const cursor = ref(0)

// When opening, park the cursor on the currently-active engine.
watch(open, (isOpen) => {
  if (isOpen) cursor.value = Math.max(0, ENGINE_META.findIndex(e => e.id === id.value))
})

function choose(engine: EngineId) {
  id.value = engine
  open.value = false
}

function onKey(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open.value = !open.value
    return
  }
  if (!open.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    open.value = false
  } else if (e.key === 'ArrowDown') {
    e.preventDefault()
    cursor.value = (cursor.value + 1) % ENGINE_META.length
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    cursor.value = (cursor.value - 1 + ENGINE_META.length) % ENGINE_META.length
  } else if (e.key === 'Enter') {
    e.preventDefault()
    choose(ENGINE_META[cursor.value]!.id)
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.cmdk-enter-active,
.cmdk-leave-active { transition: opacity 0.15s ease; }
.cmdk-enter-from,
.cmdk-leave-to { opacity: 0; }
</style>
