import { createActor } from 'xstate'
import type { Actor } from 'xstate'
import type { Subscription } from 'rxjs'
import { stepMachine } from '~/machines/stepMachine'
import type { StepState, StepSubStep } from '~/machines/stepMachine'
import { rxTween } from './rxTween'

/**
 * Shared UX step-feedback contract (see coordinator docs/ux-step-contract.md).
 * Every mutating action runs through: idle → queued → working → settling → done
 * (or → error).
 *
 * Internals: an XState actor owns the discrete state transitions; an RxJS stream
 * (rxTween) drives the continuous `progress` value. The public API is unchanged
 * so every call-site (useCards, StepBadge, app.vue, trash) keeps working.
 */

export type { StepState, StepSubStep } from '~/machines/stepMachine'

export interface RunOptions {
  /** Ordered sub-steps surfaced during `working` (e.g. enrichment stages). */
  subSteps?: StepSubStep[]
  /** Called synchronously before the async work — apply optimistic UI here. */
  optimistic?: () => void
  /** Roll back optimistic UI on error. */
  rollback?: () => void
}

const DONE_HOLD_MS = 1200
const SETTLE_MS = 350

let doneTimer: ReturnType<typeof setTimeout> | null = null
let tween: Subscription | null = null

// Client-side singleton actor — one machine drives the shared feedback badge.
let actor: Actor<typeof stepMachine> | null = null

export function useStepFeedback() {
  const state = useState<StepState>('step-state', () => 'idle')
  const progress = useState<number>('step-progress', () => 0)
  const subSteps = useState<StepSubStep[]>('step-substeps', () => [])
  const activeSubStep = useState<string | null>('step-active', () => null)
  const errorMessage = useState<string | null>('step-error', () => null)

  // Lazily boot the actor on the client and mirror its snapshots into the
  // SSR-safe refs the components bind to.
  if (import.meta.client && !actor) {
    actor = createActor(stepMachine)
    actor.subscribe((snapshot) => {
      state.value = snapshot.value as StepState
      subSteps.value = snapshot.context.subSteps
      activeSubStep.value = snapshot.context.activeSubStep
      errorMessage.value = snapshot.context.errorMessage
    })
    actor.start()
  }

  function cancelTween() {
    tween?.unsubscribe()
    tween = null
  }

  function reset() {
    if (doneTimer) { clearTimeout(doneTimer); doneTimer = null }
    cancelTween()
    actor?.send({ type: 'RESET' })
    progress.value = 0
  }

  /** Advance to a named sub-step (discrete step function, RxJS-eased progress). */
  function advanceSubStep(key: string) {
    actor?.send({ type: 'ADVANCE', key })
    const idx = subSteps.value.findIndex(s => s.key === key)
    if (idx >= 0 && subSteps.value.length > 0) {
      cancelTween()
      tween = rxTween(progress, (idx + 1) / subSteps.value.length, 300)
    }
  }

  async function run<T>(asyncFn: () => Promise<T>, opts: RunOptions = {}): Promise<T | null> {
    if (doneTimer) { clearTimeout(doneTimer); doneTimer = null }
    cancelTween()

    // queued (≤100ms perceptual)
    actor?.send({ type: 'RUN', subSteps: opts.subSteps ?? [] })
    progress.value = 0
    opts.optimistic?.()
    await nextTick()

    // working
    actor?.send({ type: 'WORK' })
    try {
      const result = await asyncFn()

      // settling — RxJS tweens progress to full
      actor?.send({ type: 'RESOLVE' })
      cancelTween()
      tween = rxTween(progress, 1, SETTLE_MS)
      await new Promise(r => setTimeout(r, SETTLE_MS))

      // done → auto idle
      actor?.send({ type: 'SETTLED' })
      doneTimer = setTimeout(reset, DONE_HOLD_MS)
      return result
    }
    catch (e: unknown) {
      opts.rollback?.()
      actor?.send({ type: 'REJECT', message: e instanceof Error ? e.message : 'Something went wrong' })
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
    reset
  }
}
