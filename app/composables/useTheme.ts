import { DEFAULT_SEED } from '~/design/palette'

/**
 * SSR-safe shared theme seed. A single hex string is the entire theme state —
 * the derived palette + persistence live in `plugins/prefs.client.ts`, which
 * watches this ref. Components just read/write `seed`.
 */
export function useTheme() {
  const seed = useState<string>('theme-seed', () => DEFAULT_SEED)
  return {
    seed,
    reset: () => { seed.value = DEFAULT_SEED }
  }
}
