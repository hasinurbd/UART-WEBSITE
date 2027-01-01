import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence } from 'framer-motion'
import * as m from 'framer-motion/m'
import { EASE } from '../lib/motion'

/* One dialog can open while another is still closing (search → project), so the page is
   released, and focus returned, only when the last one has gone. */
let openCount = 0
let returnTo = null

function lockPage() {
  if (openCount++ === 0) {
    returnTo = document.activeElement
    document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`
    document.body.style.overflow = 'hidden'
    document.getElementById('root').inert = true
  }
  return () => {
    if (--openCount > 0) return
    document.getElementById('root').inert = false
    document.body.style.overflow = ''
    document.body.style.paddingRight = ''
    returnTo?.focus?.({ preventScroll: true })
  }
}

/** Blurred-overlay modal. The page behind is made inert, so focus stays inside. */
export default function Dialog({ open, onClose, labelledBy, className = '', children }) {
  return createPortal(
    <AnimatePresence>{open && <Panel key="dialog" {...{ onClose, labelledBy, className, children }} />}</AnimatePresence>,
    document.body,
  )
}

function Panel({ onClose, labelledBy, className, children }) {
  const panel = useRef(null)
  const close = useRef(onClose)
  useEffect(() => { close.current = onClose })

  useEffect(() => {
    const unlock = lockPage()
    const first = panel.current?.querySelector('[data-autofocus]') ?? panel.current
    first?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && close.current()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      unlock()
    }
  }, [])

  return (
    <m.div
      className="fixed inset-0 z-[100] flex overflow-y-auto bg-[#02040d]/60 p-4 backdrop-blur-[14px]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <m.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative m-auto min-w-0 outline-none ${className}`}
        initial={{ opacity: 0, y: 26, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 14, scale: 0.98 }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        {children}
      </m.div>
    </m.div>
  )
}
