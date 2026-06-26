import { gsap } from 'gsap'

/**
 * Shared UX step-feedback contract (see coordinator docs/ux-step-contract.md).
 * Every mutating action runs through: idle → queued → working → settling → done
 * (or → error). GSAP eases between steps so the feel is identical across variants.
 */

export type StepState = 'idle' | 'queued' | 'working' | 'settling' | 'done' | 'error'

export interface StepSubStep {
  key: string
  label: string
}

export interface RunOptions {
  /** Ordered sub-steps surfaced during `working` (e.g. enrichment stages). */
  subSteps?: StepSubStep[]
  /** Called synchronously before the async work — apply optimistic UI here. */
  optimistic?: () => void
  /** Roll back optimistic UI on error. */
  rollback?: () => void
}

const DONE_HOLD_MS = 1200

let doneTimer: ReturnType<typeof setTimeout> | null = null

/**
 * Global singleton step machine — one shared badge drives feedback for every
 * action across the app (Nuxt `useState` gives an SSR-safe shared instance).
 */
export function useStepFeedback() {
  const state = useState<StepState>('step-state', () => 'idle')
  const progress = useState<number>('step-progress', () => 0)
  const subSteps = useState<StepSubStep[]>('step-substeps', () => [])
  const activeSubStep = useState<string | null>('step-active', () => null)
  const errorMessage = useState<string | null>('step-error', () => null)

  function reset() {
    state.value = 'idle'
    progress.value = 0
    subSteps.value = []
    activeSubStep.value = null
    errorMessage.value = null
  }

  /** Advance to a named sub-step (discrete step function, not smooth). */
  function advanceSubStep(key: string) {
    activeSubStep.value = key
    const idx = subSteps.value.findIndex(s => s.key === key)
    if (idx >= 0 && subSteps.value.length > 0) {
      const target = (idx + 1) / subSteps.value.length
      gsap.to(progress, { value: target, duration: 0.3, ease: 'power2.out' })
    }
  }

  async function run<T>(asyncFn: () => Promise<T>, opts: RunOptions = {}): Promise<T | null> {
    if (doneTimer) { clearTimeout(doneTimer); doneTimer = null }
    errorMessage.value = null
    subSteps.value = opts.subSteps ?? []
    activeSubStep.value = opts.subSteps?.[0]?.key ?? null

    // queued (≤100ms perceptual)
    state.value = 'queued'
    progress.value = 0
    opts.optimistic?.()
    await nextTick()

    // working
    state.value = 'working'
    try {
      const result = await asyncFn()

      // settling
      state.value = 'settling'
      gsap.to(progress, { value: 1, duration: 0.35, ease: 'power3.out' })
      await new Promise(r => setTimeout(r, 350))

      // done → auto idle
      state.value = 'done'
      doneTimer = setTimeout(reset, DONE_HOLD_MS)
      return result
    }
    catch (e: unknown) {
      opts.rollback?.()
      state.value = 'error'
      errorMessage.value = e instanceof Error ? e.message : 'Something went wrong'
      return null
    }
  }

  return {
    state: readonly(state),
    progress: readonly(progress),
    subSteps: readonly(subSteps),
    activeSubStep: readonly(activeSubStep),
    errorMessage: readonly(errorMessage),
    run,
    advanceSubStep,
    reset,
  }
}
