import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Emblem } from './Brand'

/* Simplified outline of Bangladesh, [lon, lat] */
const BANGLADESH = [[88.4, 26.6], [88.9, 26.3], [89.35, 26.05], [89.7, 26.15], [89.85, 25.9], [89.8, 25.3], [90.4, 25.15], [91.3, 25.18], [92, 25.18], [92.45, 24.95], [92.2, 24.5], [91.9, 24.25], [91.6, 24.15], [91.35, 24.05], [91.15, 23.6], [91.35, 23.15], [91.6, 22.95], [91.85, 23.4], [91.95, 23.7], [92.3, 23.65], [92.4, 23.2], [92.6, 22.2], [92.6, 21.4], [92.35, 20.8], [92.1, 21.15], [91.9, 21.7], [91.8, 22.25], [91.45, 22.75], [90.95, 22.5], [90.6, 22.1], [90.2, 21.85], [89.7, 21.8], [89.1, 21.7], [88.95, 22.2], [88.85, 22.9], [88.9, 23.2], [88.6, 23.6], [88.75, 24.1], [88.3, 24.4], [88.05, 24.65], [88.35, 24.9], [88.9, 25.2], [88.5, 25.5], [88.15, 25.8], [88.25, 26.15]]
/* Equirectangular is accurate enough for a country this size; scaled to a box 1 unit wide */
const project = ([lon, lat]) => [(lon - 87.85) / 4.95, (26.8 - lat) / (4.95 * 0.913)]
const OUTLINE = BANGLADESH.map(project)
const RATIO = 1.36
const inside = (x, y) => {
  let hit = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i]
    const [xj, yj] = OUTLINE[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const smoothNoise = (x, y) => {
  const [ix, iy] = [Math.floor(x), Math.floor(y)]
  const [fx, fy] = [x - ix, y - iy].map((f) => f * f * (3 - 2 * f))
  const m = (a, b, t) => a + (b - a) * t
  return m(m(hash(ix, iy), hash(ix + 1, iy), fx), m(hash(ix, iy + 1), hash(ix + 1, iy + 1), fx), fy)
}
const COLUMNS = 44
const STEP = 1 / COLUMNS
const DOTS = []
for (let row = 0; row * STEP * 0.87 < RATIO; row++) {
  for (let col = 0; col < COLUMNS; col++) {
    const [x, y] = [(col + (row % 2) / 2) * STEP, row * STEP * 0.87]
    if (inside(x, y)) DOTS.push([x, y, hash(col + 3, row + 9)])
  }
}

/** Dotted map of Bangladesh whose dark clusters slowly gather and disperse. */
export default function DotMap({ markers = [], className = '' }) {
  const ref = useRef(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let [w, raf, visible, last] = [0, 0, false, 0]
    const draw = (t) => {
      const dpr = canvas.width / w
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, w * RATIO)
      ctx.fillStyle = getComputedStyle(canvas).color
      const s = t / 9000
      for (const [x, y, h] of DOTS) {
        const v = smoothNoise(x * 8 + s, y * 8 - s * 0.6) * 0.72 + h * 0.36
        const k = Math.min(1, Math.max(0, (v - 0.68) / 0.09))
        ctx.globalAlpha = 0.3 + 0.7 * k
        ctx.beginPath()
        ctx.arc(x * w + 3, y * w + 3, w * (0.0025 + 0.0065 * k), 0, 6.3)
        ctx.fill()
      }
    }
    const loop = (t) => {
      if (!visible) return
      if (t - last > 40) { last = t; draw(t) } // 25 fps is plenty for a drift this slow
      raf = requestAnimationFrame(loop)
    }
    const ro = new ResizeObserver(([e]) => {
      w = e.contentRect.width
      if (!w) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = w * dpr
      canvas.height = w * RATIO * dpr
      draw(last)
    })
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      cancelAnimationFrame(raf)
      if (visible && !reduced) raf = requestAnimationFrame(loop)
    })
    const onTheme = () => draw(last)
    window.addEventListener('themechange', onTheme)
    ro.observe(canvas)
    io.observe(canvas)
    return () => { cancelAnimationFrame(raf); visible = false; ro.disconnect(); io.disconnect(); window.removeEventListener('themechange', onTheme) }
  }, [reduced])

  return (
    <div className={`relative ${className}`} aria-hidden="true">
      <canvas ref={ref} className="block w-full" style={{ aspectRatio: 1 / RATIO }} />
      {markers.map((m) => {
        const [x, y] = project(m)
        // The tip of the pin stands on the exact spot; the dots are drawn 3px in from the corner
        return (
          <span key={m.join()} className="absolute grid aspect-square w-[14%] -translate-x-1/2 -translate-y-[120%] place-items-center" style={{ left: `calc(${x * 100}% + 3px)`, top: `calc(${(y / RATIO) * 100}% + 3px)` }}>
            <span className="absolute inset-0 rotate-45 rounded-full rounded-br-[2px] border-2 border-accent bg-panel" />
            <Emblem className="relative block w-[84%]!" weight={9} />
          </span>
        )
      })}
    </div>
  )
}
