import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { siteContent } from '../data/siteContent'
import { EASE, Reveal } from '../lib/motion'
import DronePart from '../components/DroneParts'
import Media from '../components/Media'

const wide = window.matchMedia('(min-width: 1024px)')
function useWide() {
  const [is, set] = useState(wide.matches)
  useEffect(() => {
    const on = () => set(wide.matches)
    wide.addEventListener('change', on)
    return () => wide.removeEventListener('change', on)
  }, [])
  return is
}

// The dark drone needs a faint light edge to stand out on the dark theme
const CUTOUT = 'object-contain! dark:[filter:brightness(1.35)_drop-shadow(0_0_1px_rgb(190_208_240/.75))_drop-shadow(0_0_26px_rgb(110_145_215/.45))]'

/* Drawn parts of the drone float around the headline, with the drone below it and the specs in a row at the end. */
export default function Showcase() {
  const c = siteContent.showcase
  const ref = useRef(null)
  const floats = useWide()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 })
  const parts = floats ? c.parts : c.parts.filter((p) => p.small)

  return (
    <section id="flagship" className="pb-10 lg:pb-16">
      <div ref={ref} className="relative overflow-x-clip pt-[72vw] lg:h-[clamp(820px,60vw,1200px)] lg:pt-0">
        <ul aria-hidden="true">
          {parts.map((p, i) => (
            <Floater key={p.part} as="li" item={p} index={i} progress={smooth} floats={floats} className="absolute -translate-x-1/2 -translate-y-1/2" style={floats ? { width: `${p.w}vw` } : { left: `${p.small[0]}%`, top: `${p.small[1]}vw`, width: `${p.small[2]}vw` }}>
              <DronePart name={p.part} />
            </Floater>
          ))}
        </ul>
        <div className="relative z-10 px-5 text-center lg:absolute lg:inset-x-0 lg:top-[30%]">
          <Reveal as="h2" className="display mx-auto max-w-[9.5em] text-[clamp(42px,4.3vw,84px)] leading-[1.18]! text-balance">{c.title}</Reveal>
          <Reveal as="p" delay={0.12} className="mx-auto mt-6 max-w-[29em] text-[clamp(16px,1.05vw,20px)] leading-[1.6] text-balance text-muted">{c.text}</Reveal>
        </div>
        <Floater item={c.image} index={9} progress={smooth} floats={floats} className="mt-6 px-5 lg:mt-0 lg:w-[30vw] lg:px-0">
          <div className={c.image.cutout ? 'aspect-[4/3]' : 'aspect-[16/9] overflow-hidden rounded-[26px]'}><Media src={c.image.src} alt={c.image.alt} className={c.image.cutout ? CUTOUT : ''} /></div>
        </Floater>
      </div>
      <Reveal as="dl" amount={0.1} className="mx-auto mt-4 flex max-w-[1600px] flex-wrap justify-center gap-2 px-5 md:px-16">
        {c.specs.map((s) => (
          <div key={s.label} className="flex min-w-[30%] flex-1 flex-col-reverse justify-end rounded-[16px] bg-stone px-2 py-3.5 text-center sm:min-w-[18%] lg:min-w-0 lg:py-5">
            <dt className="mt-1 text-[12px] leading-tight text-balance text-muted lg:text-[13px]">{s.label}</dt>
            <dd className="display text-[clamp(16px,5vw,22px)] whitespace-nowrap lg:text-[clamp(16px,1.55vw,26px)]">{s.value}</dd>
          </div>
        ))}
      </Reveal>
    </section>
  )
}

/* Nested layers so each motion stays independent:
   scroll parallax › entrance › pointer hover › idle drift */
function Floater({ as = 'div', item, index, progress, floats, className = '', style, children }) {
  const reduced = useReducedMotion()
  const range = reduced || !floats ? 0 : item.depth * 190
  const y = useTransform(progress, (p) => range - 2 * range * p)
  const Tag = motion[as]
  return (
    <Tag className={`lg:absolute lg:-translate-x-1/2 lg:-translate-y-1/2 ${className}`} style={{ y, ...(floats && { left: `${item.x}%`, top: `${item.y}%` }), ...style }}>
      <motion.div
        className="h-full"
        initial={{ opacity: 0, scale: 0.86, y: 40 }}
        whileInView={{ opacity: 1, scale: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 1, delay: (index % 5) * 0.08, ease: EASE }}
      >
        <motion.div className="h-full" whileHover={floats ? { scale: 1.06, rotate: 2 } : undefined} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
          <div className="h-full" style={floats || item.small ? { animation: `drift ${5 + (index % 4) * 1.1}s ease-in-out ${-index * 1.3}s infinite alternate` } : undefined}>
            <div className="h-full" style={item.rotate ? { rotate: `${item.rotate}deg` } : undefined}>{children}</div>
          </div>
        </motion.div>
      </motion.div>
    </Tag>
  )
}
