import { useScroll, useSpring } from 'framer-motion'
import * as m from 'framer-motion/m'

/** Thin bar along the top edge that fills as `target` is read. */
export default function ReadingProgress({ target }) {
  const { scrollYProgress } = useScroll({ target, offset: ['start start', 'end end'] })
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, mass: 0.3 })
  return <div aria-hidden="true" data-progress className="fixed inset-x-0 top-0 z-[60] h-1 bg-ink/8"><m.div style={{ scaleX }} className="h-full origin-left bg-accent" /></div>
}
