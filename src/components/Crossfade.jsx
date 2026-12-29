import { useEffect, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import Media from './Media'

/** Stacks media and crossfades through them. A single entry just plays. */
export default function Crossfade({ items, seconds, fade = 1.4 }) {
  const [i, setI] = useState(0)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (items.length < 2 || reduced) return
    const id = setInterval(() => !document.hidden && setI((n) => (n + 1) % items.length), seconds * 1000)
    return () => clearInterval(id)
  }, [items.length, seconds, reduced])

  return items.map((m, k) => (
    <div key={k} className="absolute inset-0 transition-opacity ease-in-out" style={{ opacity: k === i ? 1 : 0, transitionDuration: `${fade}s` }} aria-hidden={k !== i}>
      <Media {...m} />
    </div>
  ))
}
