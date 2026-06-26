import type { Ref } from 'vue'
import { animationFrames } from 'rxjs'
import { map, takeWhile } from 'rxjs/operators'
import type { Subscription } from 'rxjs'

/**
 * RxJS-driven value tween. Emits eased frames from an `animationFrames()` stream
 * straight onto a single ref — the animation is a stream side-effect, not Vue
 * reactivity churn. Returns the Subscription so callers can cancel/replace it.
 */
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

export function rxTween(target: Ref<number>, to: number, durationMs = 300): Subscription {
  const from = target.value
  const delta = to - from

  return animationFrames()
    .pipe(
      map(({ elapsed }) => Math.min(1, elapsed / durationMs)),
      takeWhile(t => t < 1, true),
      map(easeOutCubic),
      map(t => from + delta * t)
    )
    .subscribe({
      next: (v) => { target.value = v },
      complete: () => { target.value = to }
    })
}
