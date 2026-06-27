// ─────────────────────────────────────────────────────────────────────────
// Dynamic palette — "pick one colour, the math does the rest."
//
// A single seed hex is lifted into OKLCH (perceptually-uniform space), then the
// whole Xerox token set is DERIVED from it: a paper-light background, two surface
// tints, a contrast-safe near-black ink, two muted greys, and a complementary
// accent. Because every component reads these via `var(--color-*)` (Tailwind v4
// `@theme`), writing the derived values onto <html> re-skins the entire tree —
// parent and children — in one assignment. No per-component work.
//
// OKLCH keeps the family coherent: surfaces share the seed's hue at fixed
// lightness, so any seed yields a usable, readable theme instead of mud.
// ─────────────────────────────────────────────────────────────────────────

const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const clampC = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

// ---- sRGB ↔ linear ----
const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const linearToSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

// ---- hex ↔ rgb (0..1) ----
function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  const n = h.length === 3 ? h.split('').map(x => x + x).join('') : h
  const int = Number.parseInt(n, 16)
  return [((int >> 16) & 255) / 255, ((int >> 8) & 255) / 255, (int & 255) / 255]
}

function rgbToHex(r: number, g: number, b: number): string {
  const to = (v: number) => Math.round(clamp01(v) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}

// ---- linear sRGB ↔ OKLab (Björn Ottosson's matrices) ----
function linearToOklab(r: number, g: number, b: number) {
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
  const l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s)
  return {
    L: 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_,
    a: 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_,
    b: 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_
  }
}

function oklabToLinear(L: number, a: number, b: number): [number, number, number] {
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ]
}

export function hexToOklch(hex: string) {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear) as [number, number, number]
  const { L, a, b: bb } = linearToOklab(r, g, b)
  let H = (Math.atan2(bb, a) * 180) / Math.PI
  if (H < 0) H += 360
  return { L, C: Math.hypot(a, bb), H }
}

/** OKLCH → hex, reducing chroma until the colour fits inside sRGB (no hue shift). */
export function oklchToHex(L: number, C: number, H: number): string {
  const hr = (H * Math.PI) / 180
  let c = C
  for (let i = 0; i < 24; i++) {
    const [r, g, b] = oklabToLinear(L, Math.cos(hr) * c, Math.sin(hr) * c)
    if (r >= -0.001 && r <= 1.001 && g >= -0.001 && g <= 1.001 && b >= -0.001 && b <= 1.001) {
      return rgbToHex(linearToSrgb(clamp01(r)), linearToSrgb(clamp01(g)), linearToSrgb(clamp01(b)))
    }
    c *= 0.92
  }
  const [r, g, b] = oklabToLinear(L, 0, 0)
  return rgbToHex(linearToSrgb(clamp01(r)), linearToSrgb(clamp01(g)), linearToSrgb(clamp01(b)))
}

/** The factory default — the original warm-paper Xerox background. */
export const DEFAULT_SEED = '#d9d4c6'

/** Map a seed hex onto the full set of theme CSS variables. */
export function seedToVars(seed: string): Record<string, string> {
  const { C, H } = hexToOklch(seed)
  const at = (L: number, c: number, h = H) => oklchToHex(L, c, h)

  // Near-black ink, faintly tinted by the seed hue; drives text, borders, shadows.
  const ink = at(0.2, clampC(C * 0.3, 0, 0.045))
  // Complementary high-chroma pop — the single signal colour, re-derived per seed.
  const accent = oklchToHex(0.56, Math.max(C, 0.16), (H + 180) % 360)

  return {
    '--color-paper': at(0.9, clampC(C * 0.55, 0.008, 0.05)),
    '--color-surface': at(0.955, clampC(C * 0.4, 0.006, 0.04)),
    '--color-surface-2': at(0.865, clampC(C * 0.6, 0.012, 0.06)),
    '--color-ink': ink,
    '--color-line': ink,
    '--color-muted': at(0.46, clampC(C * 0.35, 0, 0.05)),
    '--color-faint': at(0.6, clampC(C * 0.3, 0, 0.05)),
    '--color-accent': accent,
    '--shadow-hard-sm': `2px 2px 0 0 ${ink}`,
    '--shadow-hard': `4px 4px 0 0 ${ink}`,
    '--shadow-hard-lg': `7px 7px 0 0 ${ink}`
  }
}

/** Write the derived variables onto the root element — re-skins the whole app. */
export function applyTheme(seed: string, root: HTMLElement | null = typeof document !== 'undefined' ? document.documentElement : null) {
  if (!root) return
  for (const [k, v] of Object.entries(seedToVars(seed))) root.style.setProperty(k, v)
}

/** A few curated seeds for one-click theming; each is just a starting hue. */
export const THEME_PRESETS: { name: string, seed: string }[] = [
  { name: 'Xerox', seed: '#d9d4c6' },
  { name: 'Bone', seed: '#e9e3d2' },
  { name: 'Sky', seed: '#8fb3d9' },
  { name: 'Moss', seed: '#9fb88a' },
  { name: 'Rose', seed: '#d9a3b0' },
  { name: 'Slate', seed: '#9aa3b2' },
  { name: 'Amber', seed: '#e0b878' }
]
