import { setup, assign } from 'xstate'

export type CardMachineContext = {
  element: HTMLElement | null
}

export type CardMachineEvent =
  | { type: 'MOUNT', element: HTMLElement }
  | { type: 'HOVER_IN' }
  | { type: 'HOVER_OUT' }
  | { type: 'LEAVE' }
  | { type: 'ANIMATION_END' }

export const cardMachine = setup({
  types: {
    context: {} as CardMachineContext,
    events: {} as CardMachineEvent
  },
  actions: {
    setElement: assign({
      element: ({ event }) => event.type === 'MOUNT' ? event.element : null
    }),
    animateEnter: () => {},
    animateHoverIn: () => {},
    animateHoverOut: () => {},
    animateLeave: () => {}
  }
}).createMachine({
  id: 'card',
  initial: 'hidden',
  context: { element: null },
  states: {
    hidden: {
      on: {
        MOUNT: {
          target: 'entering',
          actions: ['setElement', 'animateEnter']
        }
      }
    },
    entering: {
      on: {
        ANIMATION_END: 'idle'
      }
    },
    idle: {
      on: {
        HOVER_IN: {
          target: 'hovering',
          actions: 'animateHoverIn'
        },
        LEAVE: {
          target: 'leaving',
          actions: 'animateLeave'
        }
      }
    },
    hovering: {
      on: {
        HOVER_OUT: {
          target: 'idle',
          actions: 'animateHoverOut'
        },
        LEAVE: {
          target: 'leaving',
          actions: 'animateLeave'
        }
      }
    },
    leaving: {
      on: {
        ANIMATION_END: 'hidden'
      }
    }
  }
})
