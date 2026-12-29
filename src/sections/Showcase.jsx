import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion'
import { siteContent } from '../data/siteContent'
import { EASE, Reveal } from '../lib/motion'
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

/* From 1024px up the specs float around the headline; on smaller screens they form a grid below it. */
export default function Showcase() {
  const c = siteContent.showcase
  const ref = useRef(null)
  const floats = useWide()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 })

  return (
    <section ref={ref} id="flagship" className="relative pt-24 pb-10 lg:h-[clamp(860px,62vw,1240px)] lg:py-0">
      <div className="z-10 px-5 text-center lg:absolute lg:inset-x-0 lg:top-[31%]">
        <Reveal as="h2" className="display mx-auto max-w-[9.500em] text-[clamp(42px,4.3vw,84px)] leading-[1.18]! text-balance">{c.title}</Reveal>
        <Reveal as="p" delay={0.12} className="mx-auto mt-6 max-w-[29em] text-[clamp(16px,1.05vw,20px)] leading-[1.6] text-balance text-muted">{c.text}</Reveal>
      </div>
      <ul className="mt-10 grid grid-cols-3 gap-2 px-5 lg:mt-0 lg:block lg:px-0">
        {c.items.map((item, i) => (
          <Floater key={item.label} as="li" {...{ item, floats }} index={i} progress={smooth}>
            <div className="flex h-full flex-col-reverse justify-end rounded-[1.1em] bg-stone px-1 py-3 text-center lg:px-[1.3em] lg:py-[1em] lg:shadow-[0_18px_40px_-22px_rgb(0_0_0/.35)]" style={floats ? { fontSize: `calc(clamp(13px, 1vw, 19px) * ${item.scale})` } : undefined}>
              <span className="mt-1 text-[12px] leading-tight text-muted lg:text-[max(11px,.86em)] lg:whitespace-nowrap">{item.label}</span>
              <span className="display text-[clamp(16px,5vw,22px)] whitespace-nowrap lg:text-[2.1em]">{item.value}</span>
            </div>
          </Floater>
        ))}
      </ul>
      <Floater item={c.image} index={9} progress={smooth} floats={floats} className="mt-2 px-5 lg:mt-0 lg:w-[27vw] lg:px-0">
        <div className={c.image.cutout ? 'aspect-[4/3]' : 'aspect-[16/9] overflow-hidden rounded-[26px]'}><Media src={c.image.src} alt={c.image.alt} className={c.image.cutout ? 'object-contain! dark:[filter:brightness(1.35)_drop-shadow(0_0_1px_rgb(190_208_240/.75))_drop-shadow(0_0_26px_rgb(110_145_215/.45))]' : ''} /></div>
      </Floater>
    </section>
  )
}

/* Nested layers so each motion stays independent:
   scroll parallax › entrance › pointer hover › idle drift */
function Floater({ as = 'div', item, index, progress, floats, className = '', children }) {
  const reduced = useReducedMotion()
  const range = reduced || !floats ? 0 : item.depth * 190
  const y = useTransform(progress, (p) => range - 2 * range * p)
  const Tag = motion[as]
  return (
    <Tag className={`lg:absolute lg:-translate-x-1/2 lg:-translate-y-1/2 ${className}`} style={{ y, ...(floats && { left: `${item.x}%`, top: `${item.y}%` }) }}>
      <motion.div
        className="h-full"
        initial={{ opacity: 0, scale: 0.86, y: 40 }}
        whileInView={{ opacity: 1, scale: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 1, delay: (index % 5) * 0.08, ease: EASE }}
      >
        <motion.div className="h-full" whileHover={floats ? { scale: 1.06, rotate: 2 } : undefined} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
          <div className="h-full" style={floats ? { animation: `drift ${5 + (index % 4) * 1.1}s ease-in-out ${-index * 1.3}s infinite alternate` } : undefined}>
            <div className="h-full" style={floats && item.rotate ? { rotate: `${item.rotate}deg` } : undefined}>{children}</div>
          </div>
        </motion.div>
      </motion.div>
    </Tag>
  )
}
