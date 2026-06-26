<template>
  <canvas ref="canvasEl" class="fixed inset-0 -z-10 w-full h-full pointer-events-none opacity-60" />
</template>

<script setup lang="ts">
/**
 * Lightweight 2D-canvas ambient layer behind the grid — a slow drifting
 * particle field. Satisfies the "2D canvas engine on the grid" parity axis
 * cheaply (no WebGL cost). Pauses when the tab is hidden.
 */
const canvasEl = ref<HTMLCanvasElement | null>(null)
let raf = 0
let particles: Array<{ x: number; y: number; vx: number; vy: number; r: number }> = []
let w = 0
let h = 0

function resize() {
  const cv = canvasEl.value
  if (!cv) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = window.innerWidth
  h = window.innerHeight
  cv.width = w * dpr
  cv.height = h * dpr
  const ctx = cv.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function seed() {
  const count = Math.min(48, Math.round((w * h) / 32000))
  particles = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.15,
    vy: (Math.random() - 0.5) * 0.15,
    r: 1 + Math.random() * 2,
  }))
}

function tick() {
  const cv = canvasEl.value
  const ctx = cv?.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, w, h)
  const dark = document.documentElement.classList.contains('dark')
  ctx.fillStyle = dark ? 'rgba(148,163,184,0.5)' : 'rgba(100,116,139,0.4)'
  for (const p of particles) {
    p.x += p.vx
    p.y += p.vy
    if (p.x < 0 || p.x > w) p.vx *= -1
    if (p.y < 0 || p.y > h) p.vy *= -1
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
    ctx.fill()
  }
  // faint links between near particles
  ctx.strokeStyle = dark ? 'rgba(148,163,184,0.08)' : 'rgba(100,116,139,0.08)'
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const a = particles[i]!
      const b = particles[j]!
      const dx = a.x - b.x
      const dy = a.y - b.y
      const d2 = dx * dx + dy * dy
      if (d2 < 120 * 120) {
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
    }
  }
  raf = requestAnimationFrame(tick)
}

function onVisibility() {
  if (document.hidden) { cancelAnimationFrame(raf) }
  else { raf = requestAnimationFrame(tick) }
}

onMounted(() => {
  resize()
  seed()
  raf = requestAnimationFrame(tick)
  window.addEventListener('resize', () => { resize(); seed() })
  document.addEventListener('visibilitychange', onVisibility)
})

onUnmounted(() => {
  cancelAnimationFrame(raf)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>
