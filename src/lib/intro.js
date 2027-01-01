/* The opening in index.html: the logo shows while the page loads, then flies into the header. */
const SHOW = 620 // ms, counted from the moment the logo began to appear
const LEAVE = 520

const intro = () => document.getElementById('intro')
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const frame = () => new Promise(requestAnimationFrame)

/** Waits until the logo has appeared. On a slow connection that is long over, so nothing is added. */
export async function introShown() {
  const playing = intro()?.querySelector('img').getAnimations()[0]
  if (playing) await wait(SHOW - (playing.currentTime ?? 0))
}

export async function leaveIntro() {
  const el = intro()
  if (!el) return
  try {
    const [sheet, logo] = el.children
    // In a tab in the background there are no frames until someone looks at it
    for (let i = 0; i < 20 && !document.querySelector('header .full-logo'); i++) await frame()
    await frame()
    el.style.pointerEvents = 'none'
    const spot = document.querySelector('header .full-logo')
    const options = { duration: LEAVE, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'forwards' }
    sheet.animate({ transform: ['none', 'translateY(-100%)'], borderRadius: ['0 0 0 0', '0 0 50% 50% / 0 0 18vh 18vh'] }, options)
    if (!spot) return await logo.animate({ opacity: [1, 0] }, options).finished
    spot.style.visibility = 'hidden'
    try {
      const from = logo.getBoundingClientRect()
      const to = spot.getBoundingClientRect()
      const slide = new DOMMatrix(getComputedStyle(spot.closest('header')).transform).m42 // the header is still sliding in
      const color = getComputedStyle(spot).color
      logo.animate({ color: ['#fff', '#fff', color], offset: [0, 0.65, 1] }, { ...options, easing: 'linear' }) // dark only once it is off the sheet
      await logo.animate({ transform: ['none', `translate(${to.x - from.x}px, ${to.y - slide - from.y}px) scale(${to.width / from.width})`] }, options).finished
    } finally { spot.style.visibility = '' }
  } finally { el.remove() }
}
