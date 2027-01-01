/* The opening in index.html: the logo builds itself while the page loads, then flies into the header. */
const READY = 420 // ms into the opening when the page is drawn behind it
const SHOW = 900 // and when it leaves
const FLY = 480 // the logo lands first
const LIFT = 720 // and the sky clears the header after it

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
    const [sky, logo] = el.children
    await until(SHOW)
    await idle() // moving while the page is still being drawn would stutter
    await frame()
    el.style.pointerEvents = 'none'
    const options = { duration: FLY, easing: 'cubic-bezier(.55, 0, .2, 1)', fill: 'forwards' }
    const lifted = sky.animate({ transform: ['none', `translateY(${-el.offsetHeight - sky.firstElementChild.getBoundingClientRect().height * 1.3}px)`] }, { ...options, duration: LIFT, easing: 'cubic-bezier(.6, 0, .45, 1)' }).finished
    const spot = document.querySelector('header .full-logo')
    if (!spot) return await logo.animate({ opacity: [1, 0] }, options).finished
    spot.style.visibility = 'hidden'
    try {
      const from = logo.getBoundingClientRect()
      const to = spot.getBoundingClientRect()
      const slide = new DOMMatrix(getComputedStyle(spot.closest('header')).transform).m42 // the header may still be sliding in
      const color = getComputedStyle(spot).color
      logo.animate({ color: ['#fff', color] }, { duration: 120, delay: FLY - 20, fill: 'forwards' }) // the sky leaves it about now
      logo.animate({ transform: ['none', `translate(${to.x - from.x}px, ${to.y - slide - from.y}px) scale(${to.width / from.width})`] }, options)
      await lifted
    } finally {
      spot.style.visibility = ''
      for (let i = 0; i < 4; i++) await frame() // until the header has drawn its own
      logo.remove()
    }
  } finally { el.remove() }
}
