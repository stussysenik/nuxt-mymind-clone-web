// ─────────────────────────────────────────────────────────────────────────
// CVA variant recipes — the shared WEB contract of the design system.
//
// `class-variance-authority` maps semantic variants → Tailwind class strings.
// Every web variant (Nuxt, Next, Laravel-Inertia) is Tailwind-based, so these
// recipes are portable verbatim. Components render `cardBadge({ type })` and get
// the same look in any shell; native (Swift) shells read the raw values from
// tokens.ts. Class strings are written out statically so Tailwind can scan them.
//
// Colours/shadows/fonts resolve to the semantic tokens in assets/css/main.css —
// re-skinning is editing those token VALUES, not these recipes.
// ─────────────────────────────────────────────────────────────────────────

import { cva, type VariantProps } from 'class-variance-authority'

/** Card shell — square paper tile, hard 1-bit border, lifts on hover and presses
 *  back down on click (the shadow collapses) for a tactile, physical feel. */
export const cardSurface = cva(
  'group relative overflow-hidden cursor-pointer rounded-none border-2 border-line bg-surface text-ink transition-[transform,box-shadow] duration-150 ease-out hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hard active:translate-x-0 active:translate-y-0 active:shadow-none'
)

/** Type badge — `type` drives the accent (web realization of cardTypeMeta). */
export const cardBadge = cva(
  'inline-flex items-center gap-1 mb-1.5 text-[10px] font-medium uppercase tracking-wider',
  {
    variants: {
      type: {
        article: 'text-t-article',
        image: 'text-t-image',
        note: 'text-t-note',
        product: 'text-t-product',
        book: 'text-t-book',
        video: 'text-t-video',
        social: 'text-t-social',
        movie: 'text-t-movie',
        audio: 'text-t-audio'
      }
    },
    defaultVariants: { type: 'article' }
  }
)

/** Tag chip — square, hairline ink border. */
export const cardTag = cva(
  'text-[10px] px-1.5 py-0.5 rounded-none border border-line/30 bg-surface-2 text-muted'
)

/** Filter / tab pill — square; selected inverts to solid ink; nudges on press. */
export const filterPill = cva(
  'shrink-0 text-xs px-3 py-1.5 rounded-none border-2 border-line transition-[background-color,transform] active:translate-y-px',
  {
    variants: {
      active: {
        true: 'bg-ink text-paper',
        false: 'bg-surface text-ink hover:bg-surface-2'
      }
    },
    defaultVariants: { active: false }
  }
)

/** Action button — hard-shadow GUI button. */
export const actionButton = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-none border-2 border-line font-medium transition-[transform,box-shadow,background-color] duration-100 active:translate-x-px active:translate-y-px active:shadow-none disabled:opacity-40 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        solid: 'bg-ink text-paper hover:shadow-hard-sm hover:-translate-x-0.5 hover:-translate-y-0.5',
        subtle: 'bg-surface text-ink hover:bg-surface-2',
        danger: 'bg-surface text-accent hover:bg-accent hover:text-paper'
      },
      size: {
        sm: 'text-xs px-2.5 py-1',
        md: 'text-xs px-3 py-1.5',
        lg: 'text-sm px-5 py-2.5'
      }
    },
    defaultVariants: { variant: 'solid', size: 'md' }
  }
)

/** Panel / section surface — square paper with ink border. */
export const panel = cva('rounded-none border-2 border-line bg-surface text-ink')

/** Text input / textarea — inset paper, ink border, accent focus. */
export const inputBox = cva(
  'w-full rounded-none border-2 border-line bg-surface-2 text-ink placeholder:text-faint outline-none transition-colors focus:border-accent',
  {
    variants: {
      size: {
        sm: 'text-xs px-2.5 py-1.5',
        md: 'text-sm px-3 py-2'
      }
    },
    defaultVariants: { size: 'md' }
  }
)

/** Bare icon button — border appears on hover, nudges on press. */
export const iconButton = cva(
  'inline-flex items-center justify-center p-2 rounded-none border-2 border-transparent text-muted transition-[color,border-color,transform] hover:border-line hover:text-ink active:translate-y-px'
)

export type CardBadgeVariants = VariantProps<typeof cardBadge>
export type ActionButtonVariants = VariantProps<typeof actionButton>
