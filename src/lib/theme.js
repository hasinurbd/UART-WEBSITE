import { useSyncExternalStore } from 'react'

const root = document.documentElement
const getTheme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light')
const subscribe = (fn) => {
  window.addEventListener('themechange', fn)
  return () => window.removeEventListener('themechange', fn)
}

function apply(theme) {
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#040819' : '#ffffff')
  try { localStorage.setItem('theme', theme) } catch { /* storage blocked: lasts for this visit only */ }
  window.dispatchEvent(new Event('themechange'))
}

export function toggleTheme() {
  const next = getTheme() === 'dark' ? 'light' : 'dark'
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (document.startViewTransition && !still) document.startViewTransition(() => apply(next))
  else apply(next)
}

export const useTheme = () => useSyncExternalStore(subscribe, getTheme)
