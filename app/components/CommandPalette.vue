<template>
  <Teleport to="body">
    <Transition name="cmdk">
      <div
        v-if="open"
        class="fixed inset-0 z-[80] flex items-start justify-center pt-[18vh] px-4 bg-ink/30 backdrop-blur-[2px]"
        @click.self="close"
      >
        <div
          :class="[panel(), 'w-full max-w-md shadow-hard-lg']"
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
        >
          <!-- Filter -->
          <div class="flex items-center gap-2 px-3 py-2.5 border-b-2 border-line">
            <UIcon name="i-ph-magnifying-glass-light" class="w-4 h-4 text-faint shrink-0" />
            <input
              ref="inputEl"
              v-model="query"
              type="text"
              placeholder="Type a command…"
              aria-label="Filter commands"
              class="flex-1 bg-transparent text-sm outline-none placeholder:text-faint text-ink"
            >
            <Kbd keys="esc" />
          </div>

          <!-- Grouped, registry-driven command list -->
          <ul
            ref="listEl"
            class="max-h-[50vh] overflow-y-auto p-1.5"
            role="listbox"
          >
            <template v-for="group in grouped" :key="group.name">
              <li
                class="px-2 pt-2 pb-1 text-[10px] uppercase tracking-wider text-faint select-none"
              >
                {{ group.name }}
              </li>
              <li
                v-for="item in group.items"
                :key="item.id"
                role="option"
                :aria-selected="item.flatIndex === cursor"
              >
                <button
                  :class="[
                    'w-full flex items-center gap-3 px-3 py-2 text-left transition-colors',
                    item.flatIndex === cursor ? 'bg-ink text-paper' : 'hover:bg-surface-2'
                  ]"
                  @click="runItem(item)"
                  @mouseenter="cursor = item.flatIndex"
                >
                  <span class="min-w-0 flex-1 text-sm truncate">{{ item.label }}</span>
                  <Kbd v-if="item.keys" :keys="item.keys" />
                </button>
              </li>
            </template>

            <li
              v-if="!flat.length"
              class="px-3 py-6 text-center text-xs text-faint"
            >
              No matching commands.
            </li>
          </ul>

          <p class="px-3 py-2 border-t-2 border-line text-[10px] text-faint">
            ↑↓ to move · ↵ to run · esc to close
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { panel } from '~/design/variants'
import { useKeyboard, type KeyAction } from '~/composables/useKeyboard'
import { ENGINE_META } from '~/motion/engines'

const open = useState('cmdk-open', () => false)
const { register, pushLayer, actions } = useKeyboard()
const { id: engineId } = useMotionEngine()

// Dev-only affordance: the animation-engine switcher. `dev: true` means it is
// registered and shown ONLY in dev builds — production palettes never list it.
register(ENGINE_META.map(e => ({
  id: `dev-engine-${e.id}`,
  keys: '',
  label: `Engine: ${e.label} — ${e.blurb}`,
  group: 'Developer',
  dev: true,
  run: () => { engineId.value = e.id }
})))

const query = ref('')
const cursor = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

const visible = computed(() =>
  actions.filter(a => (!a.dev || import.meta.dev) && (a.when ? a.when() : true))
)

const flat = computed(() => {
  const q = query.value.trim().toLowerCase()
  const out: (KeyAction & { flatIndex: number })[] = []
  for (const a of visible.value) {
    if (q && !a.label.toLowerCase().includes(q)) continue
    out.push(Object.assign({ flatIndex: out.length }, a))
  }
  return out
})

const grouped = computed(() => {
  const order: string[] = []
  const byGroup = new Map<string, (KeyAction & { flatIndex: number })[]>()
  for (const item of flat.value) {
    if (!byGroup.has(item.group)) { byGroup.set(item.group, []); order.push(item.group) }
    byGroup.get(item.group)!.push(item)
  }
  return order.map(name => ({ name, items: byGroup.get(name)! }))
})

watch(open, async (isOpen) => {
  if (isOpen) {
    query.value = ''
    cursor.value = 0
    pushLayer('command-palette', () => { open.value = false })
    await nextTick()
    inputEl.value?.focus()
  }
})

function close() { open.value = false }

function runItem(item: { run: () => void | Promise<void> }) {
  void item.run()
  open.value = false
}

// Arrow/Enter navigation is local to the open palette (the global listener
// yields the keyboard to the topmost layer). Esc is owned by the layer stack.
function onKey(e: KeyboardEvent) {
  if (!open.value) return
  const n = flat.value.length
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    cursor.value = n ? (cursor.value + 1) % n : 0
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    cursor.value = n ? (cursor.value - 1 + n) % n : 0
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = flat.value[cursor.value]
    if (item) runItem(item)
  }
}

watch(cursor, async () => {
  await nextTick()
  listEl.value?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
})

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<style scoped>
.cmdk-enter-active,
.cmdk-leave-active { transition: opacity 0.15s ease; }
.cmdk-enter-from,
.cmdk-leave-to { opacity: 0; }
</style>
