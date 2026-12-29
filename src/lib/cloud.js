/* Cloud-edge shapes, expressed as height fields and emitted as CSS polygon() clips.
   Everything is in 0–1 units of the clipped box, so no layout reads are needed. */
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n))
const mix = (a, b, t) => a + (b - a) * t
const pct = (n) => `${(n * 100).toFixed(2)}%`

/* [center, half-width, height]: ellipses that all rest on the bottom edge, so they always meet cleanly */
const PUFFS = [[0.13, 0.15, 0.42], [0.37, 0.22, 0.8], [0.67, 0.21, 0.94], [0.89, 0.13, 0.46]]

function cloudTop(x) {
  let top = 1
  for (const [cx, r, height] of PUFFS) {
    const d = (x - cx) / r
    if (Math.abs(d) < 1) top = Math.min(top, 1 - height * Math.sqrt(1 - d * d))
  }
  return clamp(top)
}

/* Sample points, denser at the ends so rounded corners stay smooth */
const XS = Array.from({ length: 97 }, (_, i) => (1 - Math.cos((i / 96) * Math.PI)) / 2)

/** t = 0 cloud, t = 1 rounded rectangle */
export function cardClip(t, width, height, radius) {
  if (!width || !height) return 'none'
  if (t >= 1) return `inset(0 round ${radius}px)`
  const rx = radius / width
  const ry = radius / height
  const e = clamp(t)
  const corner = (x) => {
    const d = Math.max(rx - x, x - (1 - rx), 0) / rx
    return ry - ry * Math.sqrt(Math.max(0, 1 - d * d))
  }
  const top = XS.map((x) => `${pct(x)} ${pct(mix(cloudTop(x), corner(x), e))}`)
  const bottom = [...XS].reverse().map((x) => `${pct(x)} ${pct(1 - corner(x))}`)
  return `polygon(${[...top, ...bottom].join(',')})`
}

/* Hero: the bottom edge starts flat and gathers into hanging cloud lobes. */
const LOBES = [[0, 0.36, 0], [0.1, 0.3, 0], [0.19, 0.27, 0], [0.225, 0.2, 0], [0.27, 0.06, 0], [0.35, -0.03, 0], [0.43, -0.01, 0], [0.485, 0.07, 1], [0.54, 0.02, 0], [0.61, 0.02, 0], [0.69, 0.1, 0], [0.77, 0.19, 0], [0.88, 0.24, 0], [1, 0.34, 0]]
const HERO = Array.from({ length: 97 }, (_, i) => {
  const x = i / 96
  let k = 0
  while (k < LOBES.length - 2 && x > LOBES[k + 1][0]) k++
  const p = (j) => LOBES[clamp(j, 0, LOBES.length - 1)]
  const [a, b] = [p(k), p(k + 1)]
  const h = b[0] - a[0]
  const slope = (j) => (p(j)[2] ? 0 : (p(j + 1)[1] - p(j - 1)[1]) / (p(j + 1)[0] - p(j - 1)[0]))
  const u = (x - a[0]) / h
  const [u2, u3] = [u * u, u * u * u]
  // Hermite spline through the lobe points
  const y = (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * slope(k) + (-2 * u3 + 3 * u2) * b[1] + (u3 - u2) * h * slope(k + 1)
  return [x, y]
})

/** t = 0 flat edge at the bottom of the hero, t = 1 full cloud */
export function heroClip(t) {
  if (t <= 0) return 'none'
  const edge = HERO.map(([x, y]) => `${pct(x)} ${pct(1 - Math.max(0, y + 0.03) * t)}`).reverse()
  return `polygon(0% 0%,100% 0%,${edge.join(',')})`
}
