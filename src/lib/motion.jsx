import { motion } from 'framer-motion'

export const EASE = [0.22, 1, 0.36, 1]

/** Fades and lifts its content in, once, as it enters the viewport. */
export function Reveal({ as = 'div', delay = 0, y = 28, amount = 0.25, children, ...rest }) {
  const Tag = motion[as]
  return (
    <Tag
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      {...rest}
    >
      {children}
    </Tag>
  )
}
