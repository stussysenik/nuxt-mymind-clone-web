// ─────────────────────────────────────────────────────────────────────────
// Headless keyboard command system — one listener, one registry, one Esc owner.
//
// The whole app is operable from the keyboard, fast. Every action is a data
// entry in a single registry (`{ keys, run, label, group, … }`); the same
// registry renders the ⌘K palette AND the `?` help sheet, so the shortcut
// surface is self-documenting and "headless-first": an action exists
// independent of any button that happens to render it.
//
// Scheme (collision-free against browser/OS — see design D3):
//   • single keys (no modifier) when focus is outside a text field: `/` `?` `v`
//   • `g`-prefixed mnemonic chords for go-to nav: `g e` Everything, `g g` Graph…
//   • `mod+k` opens the command palette (the discoverable superset)
//   • `Esc` is universal: it pops the topmost dismissible layer, exactly one.
// `Cmd+0`/`Cmd+1–9` (zoom/tabs) are deliberately left to the browser.
// ─────────────────────────────────────────────────────────────────────────

import { reactive } from 'vue'

export interface KeyAction {
  /** Stable id; re-registering the same id replaces the prior entry. */
  id: string
  /** Canonical key spec: 'mod+k' | '/' | '?' | 'v' | 'g e' … (chord = space). */
  keys: string
  label: string
  /** Section heading in the palette / help sheet. */
  group: string
  run: () => void | Promise<void>
  /** Optional gate; the action is inert (and hidden) when this returns false. */
  when?: () => boolean
  /** Dev-only: registered and shown only in dev builds, never in production. */
  dev?: boolean
}

interface DismissLayer {
  id: string
  close: () => void
}

// Module-singleton state. Mutated only on the client (keyboard is client-only),
// so the usual "no shared server state" caveat doesn't apply here.
const registry = reactive<KeyAction[]>([])
const layers = reactive<DismissLayer[]>([])

let installed = false
let chordPrefix = ''
let chordTimer: ReturnType<typeof setTimeout> | null = null

const isEnabled = (a: KeyAction) =>
  (!a.dev || import.meta.dev) && (a.when ? a.when() : true)

const findByKeys = (keys: string) =>
  registry.find(a => a.keys === keys && isEnabled(a))

function isTextTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false
  const tag = el.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable
}

/** Reduce a keydown to our canonical token, or '' if it's not ours to handle. */
function eventToken(e: KeyboardEvent): string {
  const k = e.key
  if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'k') return 'mod+k'
  // Any other modified combo belongs to the browser/OS — never intercept it.
  if (e.metaKey || e.ctrlKey || e.altKey) return ''
  return k
}

function clearChord() {
  chordPrefix = ''
  if (chordTimer) { clearTimeout(chordTimer); chordTimer = null }
}

function onKeydown(e: KeyboardEvent) {
  // Esc is universal and works even inside text fields: pop the topmost layer.
  if (e.key === 'Escape') {
    clearChord()
    if (layers.length) {
      e.preventDefault()
      layers[layers.length - 1]!.close()
    }
    return
  }

  const token = eventToken(e)
  if (!token) return

  // ⌘K is always live (it also closes the palette it opened).
  if (token === 'mod+k') {
    const a = findByKeys('mod+k')
    if (a) { e.preventDefault(); void a.run() }
    return
  }

  // While any overlay is open it owns the keyboard (besides Esc/⌘K above);
  // arrow/enter navigation is handled locally by that overlay.
  if (layers.length) return
  // Don't hijack typing.
  if (isTextTarget(e.target)) return

  // Second key of a chord.
  if (chordPrefix) {
    const combo = `${chordPrefix} ${token}`
    clearChord()
    const a = findByKeys(combo)
    if (a) { e.preventDefault(); void a.run() }
    return
  }

  // First key that begins a chord (e.g. `g`): arm and wait briefly for the next.
  if (registry.some(a => a.keys.startsWith(`${token} `) && isEnabled(a))) {
    chordPrefix = token
    chordTimer = setTimeout(clearChord, 1000)
    e.preventDefault()
    return
  }

  // Plain single-key action.
  const a = findByKeys(token)
  if (a) { e.preventDefault(); void a.run() }
}

function install() {
  if (installed || !import.meta.client) return
  installed = true
  window.addEventListener('keydown', onKeydown)
}

export function useKeyboard() {
  install()

  /** Register one or many actions; returns an unregister fn (auto-runs on scope
   *  dispose when called from a component setup). */
  function register(actions: KeyAction | KeyAction[]): () => void {
    const list = Array.isArray(actions) ? actions : [actions]
    for (const a of list) {
      const i = registry.findIndex(x => x.id === a.id)
      if (i === -1) registry.push(a)
      else registry[i] = a
    }
    const ids = new Set(list.map(a => a.id))
    const unregister = () => {
      for (let i = registry.length - 1; i >= 0; i--) {
        if (ids.has(registry[i]!.id)) registry.splice(i, 1)
      }
    }
    if (getCurrentScope()) onScopeDispose(unregister)
    return unregister
  }

  /** Push a dismissible layer (modal/palette/search/selection). Esc closes the
   *  topmost first. Returns a pop fn; also auto-pops on scope dispose. */
  function pushLayer(id: string, close: () => void): () => void {
    const layer: DismissLayer = { id, close }
    layers.push(layer)
    const pop = () => {
      const i = layers.indexOf(layer)
      if (i !== -1) layers.splice(i, 1)
    }
    if (getCurrentScope()) onScopeDispose(pop)
    return pop
  }

  return { register, pushLayer, actions: registry }
}

/** True on macOS, where the platform modifier renders as ⌘ rather than Ctrl. */
export function isMacPlatform(): boolean {
  if (!import.meta.client) return true
  return /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent)
}

/** Split a key spec into display parts, mapping `mod` to the platform symbol.
 *  Single source of truth for hints: callers pass `action.keys`, never literals. */
export function keyHintParts(keys: string): string[] {
  const mod = isMacPlatform() ? '⌘' : 'Ctrl'
  return keys.split(' ').map(part =>
    part === 'mod+k'
      ? `${mod}K`
      : part.replace(/^mod\+/, `${mod}`).toUpperCase()
  )
}
