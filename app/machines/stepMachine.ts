import { setup, assign } from 'xstate'

/**
 * The UX step-feedback FSM, made explicit with XState.
 * Mirrors the shared step contract: idle → queued → working → settling → done
 * (or → error). State transitions are discrete; the continuous `progress` tween
 * is driven separately by an RxJS stream (see useStepFeedback / rxTween).
 */

export type StepState = 'idle' | 'queued' | 'working' | 'settling' | 'done' | 'error'

export interface StepSubStep {
  key: string
  label: string
}

export interface StepContext {
  subSteps: StepSubStep[]
  activeSubStep: string | null
  errorMessage: string | null
}

export type StepEvent =
  | { type: 'RUN', subSteps: StepSubStep[] }
  | { type: 'WORK' }
  | { type: 'ADVANCE', key: string }
  | { type: 'RESOLVE' }
  | { type: 'SETTLED' }
  | { type: 'REJECT', message: string }
  | { type: 'RESET' }

export const stepMachine = setup({
  types: {
    context: {} as StepContext,
    events: {} as StepEvent
  },
  actions: {
    initRun: assign({
      subSteps: ({ event }) => (event.type === 'RUN' ? event.subSteps : []),
      activeSubStep: ({ event }) => (event.type === 'RUN' ? event.subSteps[0]?.key ?? null : null),
      errorMessage: () => null
    }),
    setActiveSubStep: assign({
      activeSubStep: ({ event }) => (event.type === 'ADVANCE' ? event.key : null)
    }),
    setError: assign({
      errorMessage: ({ event }) => (event.type === 'REJECT' ? event.message : 'Something went wrong')
    }),
    clear: assign({
      subSteps: () => [],
      activeSubStep: () => null,
      errorMessage: () => null
    })
  }
}).createMachine({
  id: 'step',
  initial: 'idle',
  context: { subSteps: [], activeSubStep: null, errorMessage: null },
  states: {
    idle: {
      on: { RUN: { target: 'queued', actions: 'initRun' } }
    },
    queued: {
      on: { WORK: 'working' }
    },
    working: {
      on: {
        ADVANCE: { actions: 'setActiveSubStep' },
        RESOLVE: 'settling',
        REJECT: { target: 'error', actions: 'setError' }
      }
    },
    settling: {
      on: { SETTLED: 'done' }
    },
    done: {
      on: { RESET: { target: 'idle', actions: 'clear' } }
    },
    error: {
      on: { RESET: { target: 'idle', actions: 'clear' } }
    }
  }
})
