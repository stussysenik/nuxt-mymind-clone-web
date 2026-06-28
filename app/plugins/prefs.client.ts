import { applyTheme, DEFAULT_SEED } from '~/design/palette'
import type { EngineId } from '~/motion/engines'

// Single client plugin that owns the side effects for both user prefs: restore
// from localStorage on boot, then watch → apply (theme) + persist. Keeping this
// out of the composables means the state stays pure/SSR-safe and there's exactly
// one place writing CSS variables.

const SEED_KEY = 'mymind:theme-seed'
const ENGINE_KEY = 'mymind:motion-engine'
const ENGINES = new Set<EngineId>(['css', 'gsap', 'motion'])

export default defineNuxtPlugin(() => {
  const seed = useState<string>('theme-seed', () => DEFAULT_SEED)
  const engine = useState<EngineId>('motion-engine', () => 'gsap')

  try {
    const savedSeed = localStorage.getItem(SEED_KEY)
    if (savedSeed) seed.value = savedSeed
    const savedEngine = localStorage.getItem(ENGINE_KEY) as EngineId | null
    if (savedEngine && ENGINES.has(savedEngine)) engine.value = savedEngine
  } catch { /* storage unavailable (private mode) — fall back to defaults */ }

  watch(seed, (v) => {
    applyTheme(v)
    try {
      localStorage.setItem(SEED_KEY, v)
    } catch { /* ignore */ }
  }, { immediate: true })

  watch(engine, (v) => {
    try {
      localStorage.setItem(ENGINE_KEY, v)
    } catch { /* ignore */ }
  })
})
