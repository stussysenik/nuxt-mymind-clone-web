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
              placeholder="Search your mind or type a command…"
              aria-label="Search cards or filter commands"
              class="flex-1 bg-transparent text-sm outline-none placeholder:text-faint text-ink"
            >
            <Kbd keys="esc" />
          </div>

          <!-- Grouped results: cards + jumps (when searching) then commands -->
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
                  @mouseenter="cursor = item.flatIndex ?? 0"
                >
                  <UIcon
                    v-if="item.icon"
                    :name="item.icon"
                    class="w-4 h-4 shrink-0 opacity-70"
                  />
                  <span class="min-w-0 flex-1 text-sm truncate">{{ item.label }}</span>
                  <span
                    v-if="item.sub"
                    class="shrink-0 text-[10px] uppercase tracking-wider opacity-50"
                  >{{ item.sub }}</span>
                  <Kbd v-if="item.keys" :keys="item.keys" />
                </button>
              </li>
            </template>

            <li
              v-if="!flat.length"
              class="px-3 py-6 text-center text-xs text-faint"
            >
              Nothing found.
            </li>
          </ul>

          <p class="px-3 py-2 border-t-2 border-line text-[10px] text-faint">
            ↑↓ to move · ↵ to open · esc to close
          </p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import type { Card, CardType } from '~/types'
import { panel } from '~/design/variants'
import { cardTypeMeta, cardTypeLabel } from '~/design/tokens'
import { useKeyboard } from '~/composables/useKeyboard'
import { toLocalCard } from '~/lib/api'
import { ENGINE_META } from '~/motion/engines'

const api = useMymindApi()
const open = useState('cmdk-open', () => false)
const { register, pushLayer, actions } = useKeyboard()
const { id: engineId } = useMotionEngine()
const { open: openDetail } = useCardDetail()
const feedFilter = useState<string>('feed-filter', () => '')
const route = useRoute()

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

// One normalized row type so cards, type-jumps, and commands navigate uniformly.
interface PItem {
  id: string
  label: string
  group: string
  keys?: string
  sub?: string
  icon?: string
  flatIndex?: number
  run: () => void | Promise<void>
}

const query = ref('')
const cursor = ref(0)
const inputEl = ref<HTMLInputElement | null>(null)
const listEl = ref<HTMLElement | null>(null)

// ── Live card search (the launcher half) ──────────────────────────────────
// Direct hit on the shared mymind-api search seam — no step-feedback badge
// (that's a feed concern). Debounced + stale-guarded so a slow reply never
// clobbers a newer query.
const cardHits = ref<Card[]>([])
let searchSeq = 0
let debounce: ReturnType<typeof setTimeout> | null = null

watch(query, (q) => {
  cursor.value = 0
  const term = q.trim()
  if (debounce) clearTimeout(debounce)
  if (!term) { cardHits.value = []; searchSeq++; return }
  debounce = setTimeout(async () => {
    const seq = ++searchSeq
    try {
      const { data } = await api.v1.search.get({ query: { q: term } })
      if (seq === searchSeq) cardHits.value = (data?.cards ?? []).map(toLocalCard).slice(0, 6)
    } catch {
      if (seq === searchSeq) cardHits.value = []
    }
  }, 140)
})

const CARD_TYPES = Object.keys(cardTypeMeta) as CardType[]

function cardLabel(c: Card): string {
  return c.title?.trim() || c.url || c.content?.slice(0, 60) || 'Untitled'
}

function openCardFromPalette(c: Card) {
  open.value = false
  openDetail(c)
}

async function jumpToType(t: CardType) {
  open.value = false
  feedFilter.value = t
  if (route.path !== '/') await navigateTo('/')
}

// Registry commands, gated by dev/when (every navigable part of the app).
const visible = computed(() =>
  actions.filter(a => (!a.dev || import.meta.dev) && (a.when ? a.when() : true))
)

// Unified, grouped list. While searching, matching cards + type-jumps lead, then
// command matches. Empty query = the full command menu (reach any view/action).
const grouped = computed<{ name: string, items: PItem[] }[]>(() => {
  const q = query.value.trim().toLowerCase()
  const groups: { name: string, items: PItem[] }[] = []
  const bucket = (name: string) => {
    let g = groups.find(x => x.name === name)
    if (!g) { g = { name, items: [] }; groups.push(g) }
    return g
  }

  if (q) {
    for (const c of cardHits.value) {
      bucket('Cards').items.push({
        id: `card-${c.id}`,
        label: cardLabel(c),
        group: 'Cards',
        sub: cardTypeLabel(c.type),
        icon: cardTypeMeta[c.type]?.icon,
        run: () => openCardFromPalette(c)
      })
    }
    for (const t of CARD_TYPES) {
      if (!cardTypeLabel(t).toLowerCase().includes(q) && !t.includes(q)) continue
      bucket('Jump to').items.push({
        id: `type-${t}`,
        label: cardTypeLabel(t),
        group: 'Jump to',
        sub: 'filter',
        icon: cardTypeMeta[t]?.icon,
        run: () => jumpToType(t)
      })
    }
  }

  for (const a of visible.value) {
    if (q && !a.label.toLowerCase().includes(q)) continue
    bucket(a.group).items.push({ id: a.id, label: a.label, group: a.group, keys: a.keys, run: a.run })
  }

  // Number items in visual order so arrow-nav matches what's on screen.
  let i = 0
  for (const g of groups) for (const it of g.items) it.flatIndex = i++
  return groups
})

const flat = computed<PItem[]>(() => grouped.value.flatMap(g => g.items))

let popPalette: (() => void) | null = null

watch(open, async (isOpen) => {
  if (isOpen) {
    query.value = ''
    cursor.value = 0
    cardHits.value = []
    popPalette = pushLayer('command-palette', () => { open.value = false })
    await nextTick()
    inputEl.value?.focus()
  } else {
    popPalette?.()
    popPalette = null
  }
})

function close() { open.value = false }

function runItem(item: PItem) {
  void item.run()
  open.value = false
}

// Arrow/Enter navigation is local to the open palette (the global listener
// yields the keyboard to the topmost layer). Esc is owned by the layer stack.
function onKey(e: KeyboardEvent) {
  if (!open.value) return
  const items = flat.value
  const n = items.length
  if (e.key === 'ArrowDown') {
    e.preventDefault()
    cursor.value = n ? (cursor.value + 1) % n : 0
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    cursor.value = n ? (cursor.value - 1 + n) % n : 0
  } else if (e.key === 'Enter') {
    e.preventDefault()
    const item = items[cursor.value]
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
