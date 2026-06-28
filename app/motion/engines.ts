// ─────────────────────────────────────────────────────────────────────────
// Swappable motion engines — the same choreography, three different physics.
//
// Components don't know which library is animating them; they call the engine
// interface (cardEnter / cardHover / cardLeave / modal) and the active engine —
// chosen via ⌘K — supplies the feel. The three are tuned to be *obviously*
// different so switching is visible at a glance:
//
//   • css    → Web Animations API, crisp ease-out, no overshoot. The "honest"
//              platform baseline. Snappy, restrained.
//   • gsap   → back.out overshoot + theatrical stagger. Punchy, springy-by-curve.
//   • motion → motion.dev real spring physics. Bouncy, organic settle/wobble.
//
// Every method cancels its own in-flight work and lands on the SAME rest state
// (opacity 1, translate 0, scale 1) so engines can be swapped mid-life without
// leaving an element stranded.
// ─────────────────────────────────────────────────────────────────────────

import { gsap } from 'gsap'

export type EngineId = 'css' | 'gsap' | 'motion'

export interface MotionEngine {
  id: EngineId
  /** entrance: faded/below/shrunk → resting, staggered by grid index */
  cardEnter: (el: HTMLElement, index: number, done?: () => void) => void
  /** hover lift + reveal/hide the corner actions overlay */
  cardHover: (el: HTMLElement, actions: HTMLElement, hovering: boolean) => void
  /** exit: shrink/fade away, then `done` (which removes the card) */
  cardLeave: (el: HTMLElement, done: () => void) => void
  /** modal open(true)/close(false): backdrop fade + panel pop */
  modal: (backdrop: HTMLElement, panel: HTMLElement, open: boolean, done: () => void) => void
}

const enterDelay = (index: number) => Math.min(index * 0.05, 0.5)

// ─────────────────────────────────────────── CSS (Web Animations API) ──────
// Compositor-driven, platform-native. Deliberately overshoot-free so it reads
// as the "plain CSS" baseline next to the springy engines.
function waapi(el: HTMLElement, frames: Keyframe[], opts: KeyframeAnimationOptions, done?: () => void) {
  el.getAnimations().forEach(a => a.cancel())
  const anim = el.animate(frames, { fill: 'both', easing: 'cubic-bezier(0.2, 0, 0, 1)', ...opts })
  anim.onfinish = () => {
    try {
      anim.commitStyles()
    } catch { /* element may be detached */ }
    anim.cancel()
    done?.()
  }
  return anim
}

const cssEngine: MotionEngine = {
  id: 'css',
  cardEnter(el, index, done) {
    waapi(el, [
      { opacity: 0, transform: 'translateY(22px) scale(0.97)' },
      { opacity: 1, transform: 'translateY(0) scale(1)' }
    ], { duration: 380, delay: enterDelay(index) * 1000 }, done)
  },
  cardHover(el, actions, hovering) {
    el.style.transition = 'transform 180ms cubic-bezier(0.2, 0, 0, 1)'
    el.style.transform = hovering ? 'translateY(-2px)' : 'translateY(0)'
    actions.style.transition = 'opacity 180ms ease'
    actions.style.opacity = hovering ? '1' : '0'
    actions.style.pointerEvents = hovering ? 'auto' : 'none'
  },
  cardLeave(el, done) {
    waapi(el, [
      { opacity: 1, transform: 'translateY(0) scale(1)' },
      { opacity: 0, transform: 'translateY(8px) scale(0.94)' }
    ], { duration: 260, easing: 'cubic-bezier(0.4, 0, 1, 1)' }, done)
  },
  modal(backdrop, panel, open, done) {
    waapi(backdrop, open ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }],
      { duration: open ? 260 : 180 })
    waapi(panel, open
      ? [{ opacity: 0, transform: 'translateY(16px) scale(0.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }]
      : [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(8px) scale(0.97)' }],
    { duration: open ? 320 : 180, easing: open ? 'cubic-bezier(0.2, 0, 0, 1)' : 'cubic-bezier(0.4, 0, 1, 1)' }, done)
  }
}

// ──────────────────────────────────────────────────────────── GSAP ─────────
// Tween-curve "spring": back.out overshoot + bigger travel. Theatrical.
const gsapEngine: MotionEngine = {
  id: 'gsap',
  cardEnter(el, index, done) {
    gsap.killTweensOf(el)
    gsap.set(el, { opacity: 0, y: 30, scale: 0.95 })
    gsap.to(el, {
      opacity: 1, y: 0, scale: 1, duration: 0.5,
      delay: enterDelay(index), ease: 'back.out(1.6)', onComplete: done
    })
  },
  cardHover(el, actions, hovering) {
    gsap.killTweensOf(el)
    gsap.killTweensOf(actions)
    gsap.to(el, { y: hovering ? -2 : 0, duration: hovering ? 0.2 : 0.25, ease: 'power2.out' })
    gsap.to(actions, {
      opacity: hovering ? 1 : 0, duration: hovering ? 0.2 : 0.15, ease: 'power2.out',
      onStart: () => { if (hovering) actions.style.pointerEvents = 'auto' },
      onComplete: () => { if (!hovering) actions.style.pointerEvents = 'none' }
    })
  },
  cardLeave(el, done) {
    gsap.killTweensOf(el)
    gsap.to(el, { opacity: 0, scale: 0.9, y: 10, duration: 0.3, ease: 'power2.in', onComplete: done })
  },
  modal(backdrop, panel, open, done) {
    gsap.killTweensOf([backdrop, panel])
    if (open) {
      gsap.set(backdrop, { opacity: 0 })
      gsap.set(panel, { scale: 0.95, opacity: 0, y: 20 })
      gsap.to(backdrop, { opacity: 1, duration: 0.3, ease: 'power2.out' })
      gsap.to(panel, { scale: 1, opacity: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)', onComplete: done })
    } else {
      gsap.to(backdrop, { opacity: 0, duration: 0.2, ease: 'power2.in' })
      gsap.to(panel, { scale: 0.95, opacity: 0, y: 10, duration: 0.2, ease: 'power2.in', onComplete: done })
    }
  }
}

// ────────────────────────────────────────────────────── motion.dev ─────────
// Real spring physics — lazy-loaded so the bundle only pays for it on first use.
// Bouncier, with a natural settle the curve-based engines can't reproduce.
type MotionAnimate = typeof import('motion')['animate']
let animateFn: MotionAnimate | null = null
const loadMotion = () =>
  animateFn ? Promise.resolve(animateFn) : import('motion').then(m => (animateFn = m.animate))

// motion v12 returns playback controls; `.finished` resolves on completion.
function whenDone(controls: { finished: Promise<unknown> }, done?: () => void) {
  if (done) controls.finished.then(() => done()).catch(() => { /* interrupted */ })
}

const motionEngine: MotionEngine = {
  id: 'motion',
  cardEnter(el, index, done) {
    loadMotion().then((animate) => {
      const c = animate(el,
        { opacity: [0, 1], y: [34, 0], scale: [0.92, 1] },
        { type: 'spring', stiffness: 460, damping: 18, delay: enterDelay(index) })
      whenDone(c, done)
    })
  },
  cardHover(el, actions, hovering) {
    loadMotion().then((animate) => {
      animate(el, { y: hovering ? -3 : 0 }, { type: 'spring', stiffness: 520, damping: 16 })
      actions.style.pointerEvents = hovering ? 'auto' : 'none'
      animate(actions, { opacity: hovering ? 1 : 0 }, { duration: 0.18 })
    })
  },
  cardLeave(el, done) {
    loadMotion().then((animate) => {
      const c = animate(el, { opacity: [1, 0], scale: [1, 0.88], y: [0, 12] },
        { type: 'spring', stiffness: 500, damping: 30 })
      whenDone(c, done)
    })
  },
  modal(backdrop, panel, open, done) {
    loadMotion().then((animate) => {
      animate(backdrop, { opacity: open ? [0, 1] : [1, 0] }, { duration: open ? 0.3 : 0.18 })
      const c = animate(panel,
        open ? { opacity: [0, 1], y: [24, 0], scale: [0.92, 1] } : { opacity: [1, 0], y: [0, 12], scale: [1, 0.94] },
        open ? { type: 'spring', stiffness: 420, damping: 17 } : { duration: 0.18 })
      whenDone(c, done)
    })
  }
}

const ENGINES: Record<EngineId, MotionEngine> = {
  css: cssEngine,
  gsap: gsapEngine,
  motion: motionEngine
}

// Reduced-motion engine: lands every element on its rest state immediately, no
// travel/overshoot, still firing `done` so the state machines complete. Honors
// `prefers-reduced-motion: reduce` without making the UI feel broken.
const reducedEngine: MotionEngine = {
  id: 'css',
  cardEnter(el, _index, done) {
    el.style.opacity = '1'
    el.style.transform = 'none'
    done?.()
  },
  cardHover(el, actions, hovering) {
    actions.style.opacity = hovering ? '1' : '0'
    actions.style.pointerEvents = hovering ? 'auto' : 'none'
  },
  cardLeave(_el, done) {
    done()
  },
  modal(backdrop, panel, open, done) {
    backdrop.style.opacity = open ? '1' : '0'
    panel.style.opacity = open ? '1' : '0'
    panel.style.transform = 'none'
    done()
  }
}

function prefersReducedMotion(): boolean {
  return !!(import.meta.client && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
}

// Resolved fresh at each gesture, so toggling the OS setting takes effect live.
export function resolveEngine(id: EngineId): MotionEngine {
  if (prefersReducedMotion()) return reducedEngine
  return ENGINES[id] ?? gsapEngine
}

/** ⌘K palette copy — id, label, and the one-line "what it feels like". */
export const ENGINE_META: { id: EngineId, label: string, blurb: string }[] = [
  { id: 'css', label: 'CSS', blurb: 'Native Web Animations. Crisp, no overshoot.' },
  { id: 'gsap', label: 'GSAP', blurb: 'Theatrical overshoot + stagger.' },
  { id: 'motion', label: 'Motion.dev', blurb: 'Real spring physics. Bouncy settle.' }
]
