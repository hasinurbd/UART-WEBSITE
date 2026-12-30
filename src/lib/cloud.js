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

/* Hero: the bottom edge starts flat and gathers into round puffs that hang like the underside of a cloud.
   [center, radius] in parts of the width, then how far above the bottom edge the puff ends. Neighbors must overlap. Phones and tablets get fewer, larger ones. */
const WIDE = [[0, 0.17, 0.29], [0.19, 0.14, 0.165], [0.395, 0.17, 0], [0.62, 0.15, 0.05], [0.81, 0.13, 0.17], [1, 0.16, 0.29]]
const UPRIGHT = [[0.13, 0.2, 0.11], [0.47, 0.24, 0], [0.84, 0.22, 0.07]]
const STEPS = 200

/** Height of the edge above the bottom, left to right. `round` turns a radius in widths into heights, so the puffs stay circles. */
function underside(puffs, round) {
  let edge = Array.from({ length: STEPS + 1 }, (_, i) => Math.min(...puffs.map(([cx, r, end]) => {
    const d = Math.abs(i / STEPS - cx) / r
    return d < 1 ? end + r * round * (1 - Math.sqrt(1 - d * d)) : Infinity
  })))
  // Softens the notches where two puffs meet
  for (let pass = 0; pass < 6; pass++) edge = edge.map((y, i) => (edge[Math.max(0, i - 1)] + 2 * y + edge[Math.min(STEPS, i + 1)]) / 4)
  const lowest = Math.min(...edge)
  return edge.map((y) => y - lowest)
}

let drawn = {}

/** t = 0 flat edge at the bottom of the hero, t = 1 full cloud; `aspect` = width / height */
export function heroClip(t, aspect) {
  if (t <= 0) return 'none'
  if (drawn.aspect !== aspect) {
    const depth = Math.min(1, aspect * 0.62 + 0.2) // a narrow screen gets a shallower cloud
    drawn = { aspect, edge: underside(aspect < 1.1 ? UPRIGHT : WIDE, Math.min(1.8, aspect) / depth).map((y) => y * depth) }
  }
  return `polygon(0% 0%,100% 0%,${drawn.edge.map((y, i) => `${pct(i / STEPS)} ${pct(1 - y * clamp(t))}`).reverse().join(',')})`
}
