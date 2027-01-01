import { useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { siteContent } from '../data/siteContent'
import { heroClip } from '../lib/cloud'
import { opening } from '../lib/intro'
import { EASE } from '../lib/motion'
import Media from '../components/Media'

export default function Hero() {
  const c = siteContent.hero
  const ref = useRef(null)
  const reduced = useReducedMotion()
  const [late] = useState(opening)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  // The flat bottom edge gathers into a cloud over the first ~60% of the scroll
  const clipPath = useTransform(scrollYProgress, (p) => heroClip(p / 0.6, window.innerWidth / window.innerHeight))
  const drift = useTransform(scrollYProgress, [0, 1], ['0%', reduced ? '0%' : '16%'])

  // Clear the lower text before the cloud edge reaches it
  const fade = useTransform(scrollYProgress, [0.12, 0.34], [1, 0])

  return (
    <section ref={ref} id="top" className="relative h-svh min-h-[560px]">
      <motion.div style={{ clipPath }} className="absolute inset-0 overflow-hidden bg-[#2d6696] text-cream">
        <motion.div style={{ y: drift }} className="absolute inset-0">
          <Media {...c.scene} eager />
        </motion.div>
        <div className="absolute inset-0 bg-[linear-gradient(to_top,rgb(4_8_25/.62),rgb(4_8_25/.12)_52%,rgb(4_8_25/.16)),radial-gradient(ellipse_at_center,rgb(4_8_25/.28),transparent_70%)]" />
        {/* Equal outer rows keep the headline centered; the lower block can grow without overlapping it */}
        <div className="absolute inset-0 grid grid-rows-[1fr_auto_1fr] px-5 pt-20 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, delay: late + 0.25, ease: EASE }}
            className="display row-start-2 mx-auto max-w-[8em] text-[clamp(48px,min(8.600vw,17vh),180px)] leading-[1.02]! text-balance"
          >
            {c.title}
          </motion.h1>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: late + 0.6, ease: EASE }}
            className="row-start-3"
          >
            <motion.div style={{ opacity: fade }} className="flex h-full flex-col items-center justify-end gap-6 pt-6 pb-20 md:gap-7 md:pb-[clamp(28px,6vh,72px)]"
          >
            <p className="max-w-[38em] text-[16px] leading-[1.55] font-medium text-balance sm:text-[18px]">{c.subtitle}</p>
            <dl className="flex gap-10 md:gap-14">
              {c.stats.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="mt-1.5 text-[11px] font-semibold tracking-[.12em]">{s.label}</dt>
                  <dd className="display text-[clamp(28px,2.600vw,44px)] leading-none!">{s.value}</dd>
                </div>
              ))}
            </dl>
            </motion.div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  )
}
