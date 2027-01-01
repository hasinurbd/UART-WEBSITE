/* The opening in index.html: the logo builds itself while the page loads, then flies into the header. */
const READY = 420 // ms into the opening when the page is drawn behind it
const SHOW = 900 // and when it leaves
const LEAVE = 620

const intro = () => document.getElementById('intro')
const wait = (ms) => new Promise((done) => setTimeout(done, ms))
const frame = () => new Promise(requestAnimationFrame)
const idle = () => new Promise((done) => (window.requestIdleCallback ? requestIdleCallback(done, { timeout: 250 }) : setTimeout(done, 60)))
/** Waits for a moment of the opening. On a slow connection it is long past, so nothing is added. */
const until = async (ms) => {
  const playing = intro()?.querySelector('.disc').getAnimations()[0]
  if (playing) await wait(ms - (document.timeline.currentTime - (playing.startTime ?? document.timeline.currentTime)))
}

/** Extra seconds for what should move in only once the opening has left. */
export const opening = () => (intro() ? 0.5 : 0)
export const introShown = () => until(READY)

export async function leaveIntro() {
  const el = intro()
  if (!el) return
  try {
    const [back, sky, logo] = el.children
    await until(SHOW)
    await idle() // moving while the page is still being drawn would stutter
    await frame()
    el.style.pointerEvents = 'none'
    const options = { duration: LEAVE, easing: 'cubic-bezier(.55, 0, .2, 1)', fill: 'forwards' }
    const lift = { transform: ['none', `translateY(${-el.offsetHeight - sky.firstElementChild.getBoundingClientRect().height * 1.3}px)`] }
    sky.animate(lift, options)
    const last = back.animate(lift, { ...options, delay: 80 }).finished
    const spot = document.querySelector('header .full-logo')
    if (!spot) return await logo.animate({ opacity: [1, 0] }, options).finished
    spot.style.visibility = 'hidden'
    try {
      const from = logo.getBoundingClientRect()
      const to = spot.getBoundingClientRect()
      const slide = new DOMMatrix(getComputedStyle(spot.closest('header')).transform).m42 // the header may still be sliding in
      const color = getComputedStyle(spot).color
      logo.animate({ color: ['#fff', '#fff', color, color], offset: [0, 0.6, 0.85, 1] }, { ...options, easing: 'linear' }) // dark only once it is off the sky
      await logo.animate({ transform: ['none', `translate(${to.x - from.x}px, ${to.y - slide - from.y}px) scale(${to.width / from.width})`] }, options).finished
    } finally {
      spot.style.visibility = ''
      for (let i = 0; i < 4; i++) await frame() // until the header has drawn its own
      logo.remove()
    }
    await last
  } finally { el.remove() }
}
