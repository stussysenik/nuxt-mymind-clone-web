import { setup, assign } from 'xstate'

export type ModalMachineContext = {
  panelElement: HTMLElement | null
  backdropElement: HTMLElement | null
}

export type ModalMachineEvent =
  | { type: 'OPEN', panelElement: HTMLElement, backdropElement: HTMLElement }
  | { type: 'CLOSE' }
  | { type: 'ANIMATION_END' }

export const modalMachine = setup({
  types: {
    context: {} as ModalMachineContext,
    events: {} as ModalMachineEvent
  },
  actions: {
    setElements: assign({
      panelElement: ({ event }) => event.type === 'OPEN' ? event.panelElement : null,
      backdropElement: ({ event }) => event.type === 'OPEN' ? event.backdropElement : null
    }),
    animateOpen: () => {},
    animateClose: () => {}
  }
}).createMachine({
  id: 'modal',
  initial: 'closed',
  context: { panelElement: null, backdropElement: null },
  states: {
    closed: {
      on: {
        OPEN: {
          target: 'opening',
          actions: ['setElements', 'animateOpen']
        }
      }
    },
    opening: {
      on: {
        ANIMATION_END: 'opened',
        CLOSE: {
          target: 'closing',
          actions: 'animateClose'
        }
      }
    },
    opened: {
      on: {
        CLOSE: {
          target: 'closing',
          actions: 'animateClose'
        }
      }
    },
    closing: {
      on: {
        ANIMATION_END: 'closed',
        OPEN: {
          target: 'opening',
          actions: ['setElements', 'animateOpen']
        }
      }
    }
  }
})
