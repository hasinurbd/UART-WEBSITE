import { useEffect, useRef, useState } from 'react'
import { useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import * as m from 'framer-motion/m'
import { siteContent } from '../data/siteContent'
import { cardClip } from '../lib/cloud'
import { Reveal } from '../lib/motion'
import Media from '../components/Media'

const clamp01 = (n) => Math.min(1, Math.max(0, n))
const RADIUS = 26

function useSize(ref) {
  const [size, set] = useState([0, 0])
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => set([e.contentRect.width, e.contentRect.height]))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])
  return size
}

/* The stage pins to the viewport while the steps play. Each new photo rises from
   below as a cloud, squares off into a card, and settles on top of the last one. */
export default function Vision() {
  const { title, steps } = siteContent.vision
  const track = useRef(null)
  const frame = useRef(null)
  const size = useSize(frame)
  const pinned = useScroll({ target: track, offset: ['start start', 'end end'] })
  const entering = useScroll({ target: track, offset: ['start end', 'start start'] })
  const spring = { stiffness: 160, damping: 32, mass: 0.35 }
  const progress = useSpring(pinned.scrollYProgress, spring)
  const intro = useSpring(entering.scrollYProgress, spring)

  return (
    <section ref={track} id="vision" className="relative" style={{ height: `${100 + (steps.length - 1) * 75 + 25}vh`, scrollMarginTop: 0 }}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="shell flex h-full flex-col pt-[clamp(84px,12vh,130px)]">
          <Reveal as="h2" className="display text-[clamp(42px,4vw,72px)]">{title}</Reveal>
          <div className="relative mt-[clamp(20px,5.5vh,64px)] grid flex-1 content-start gap-x-[52px] gap-y-6 md:grid-cols-[1.5fr_1fr]">
            <div ref={frame} className="relative aspect-[1.86] max-h-[52vh] w-full">
              {steps.map((s, i) => <Photo key={s.number} {...{ step: s, i, count: steps.length, progress, intro, size }} />)}
            </div>
            <div className="relative min-h-[300px]">
              {steps.map((s, i) => <StepText key={s.number} {...{ step: s, i, count: steps.length, progress }} />)}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* Portion of the pinned scroll in which step i (>0) arrives */
const arrival = (p, i, count) => {
  const seg = 1 / (count - 1 + 0.25)
  return clamp01((p - (i - 0.85) * seg) / (0.75 * seg))
}

function Photo({ step, i, count, progress, intro, size: [w, h] }) {
  const reduced = useReducedMotion()
  const source = i === 0 ? intro : progress
  const at = (p) => (i === 0 ? clamp01((p - 0.35) / 0.6) : arrival(p, i, count))
  const y = useTransform(source, (p) => (i === 0 ? 0 : (1 - at(p)) * (window.innerHeight * 0.85)))
  const clipPath = useTransform(source, (p) => cardClip(reduced ? 1 : clamp01((at(p) - 0.12) / 0.5), w, h, RADIUS))
  return (
    <m.div style={{ y, clipPath }} className="absolute inset-0 overflow-hidden will-change-transform">
      <Media {...step.media} />
    </m.div>
  )
}

// On phones the text sits under the photo, so it waits for the photo to land
const stacked = () => window.innerWidth < 768

function StepText({ step, i, count, progress }) {
  const inn = (p) => (i === 0 ? 1 : clamp01((arrival(p, i, count) - (stacked() ? 0.8 : 0.55)) / (stacked() ? 0.2 : 0.35)))
  const out = (p) => (i === count - 1 ? 0 : clamp01((arrival(p, i + 1, count) - 0.12) / 0.3))
  const opacity = useTransform(progress, (p) => inn(p) * (1 - out(p)))
  const y = useTransform(progress, (p) => (1 - inn(p)) * (stacked() ? 24 : 70) - out(p) * 28)
  const visibility = useTransform(opacity, (o) => (o < 0.02 ? 'hidden' : 'visible'))
  return (
    <m.div style={{ opacity, y, visibility }} className="absolute inset-x-0 top-0 md:top-10">
      <span className="inline-block rounded-full border border-line bg-stone px-3 py-1.5 text-[11px] leading-none font-semibold tracking-wide">{step.number}</span>
      <h3 className="mt-4 max-w-[10em] text-[clamp(28px,2.7vw,46px)] leading-[1.12] font-medium tracking-[-.035em]">{step.title}</h3>
      <p className="mt-5 max-w-[42ch] text-[15px] leading-[1.6] text-muted md:mt-8">{step.text}</p>
    </m.div>
  )
}
