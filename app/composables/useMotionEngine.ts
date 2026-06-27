import { type EngineId, ENGINE_META, resolveEngine } from '~/motion/engines'

export { type EngineId, ENGINE_META, resolveEngine }

/**
 * SSR-safe shared choice of animation engine (⌘K switches it). Persistence
 * lives in `plugins/prefs.client.ts`. Components read `id` reactively and call
 * `resolveEngine(id.value)` at animation time so a switch takes effect on the
 * next gesture (and components watching `id` can replay to show it instantly).
 */
export function useMotionEngine() {
  const id = useState<EngineId>('motion-engine', () => 'gsap')
  return { id }
}
