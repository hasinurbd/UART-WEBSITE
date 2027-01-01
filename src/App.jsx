import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration, useLocation, useNavigate } from 'react-router'
import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion'
import { siteContent } from './data/siteContent'
import { countVisit } from './lib/api'
import { UIContext } from './lib/ui'
import Navbar from './components/Navbar'
import SponsorModal from './components/SponsorModal'
import SearchModal from './components/SearchModal'
import { CookieButton, CookieModal } from './components/Cookies'
import Footer from './sections/Footer'
import HomePage from './pages/HomePage'
import NotFound from './pages/NotFound'
import ProjectPage from './pages/ProjectPage'
import StoriesPage from './pages/StoriesPage'
import StoryPage from './pages/StoryPage'
import { AdvisorsPage, ContactPage, GalleryPage, JoinPage, LegalPage, ProjectsPage, SponsorPage, TeamPage } from './pages/simple'

const Admin = lazy(() => import('./admin/Admin'))

/** Opening a link such as /join#apply: stays on that section while the page around it settles. */
function useLanding(pathname, hash) {
  const navigate = useNavigate()
  const first = useRef(true)
  useEffect(() => {
    const arrived = first.current
    first.current = false
    if (hash === '#top') navigate(pathname, { replace: true }) // the home address is just /
    if (!hash || hash === '#top' || !arrived) return
    const go = () => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView()
    const timers = [0, 120, 400, 900].map((ms) => setTimeout(go, ms))
    const stop = () => timers.forEach(clearTimeout)
    const events = ['wheel', 'touchstart', 'keydown', 'pointerdown']
    events.forEach((e) => window.addEventListener(e, stop, { once: true, passive: true }))
    return () => { stop(); events.forEach((e) => window.removeEventListener(e, stop)) }
  }, [pathname, hash, navigate])
}

/** Header, footer and dialogs shared by every public page. */
function Site() {
  const [dialog, setDialog] = useState(null) // null | 'sponsor' | 'cookies' | 'search'
  const ui = useMemo(() => ({ open: setDialog }), [])
  const close = () => setDialog(null)
  const { pathname, hash } = useLocation()
  useLanding(pathname, hash)

  useEffect(() => { countVisit(pathname) }, [pathname])

  useEffect(() => {
    const { favicon } = siteContent.meta
    if (favicon) Object.assign(document.querySelector('link[rel="icon"]'), { type: '', href: favicon })
  }, [])

  // Ctrl/Cmd + K or "/" opens search
  useEffect(() => {
    const onKey = (e) => {
      const typing = e.target.closest?.('input, textarea, select, [contenteditable]')
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing)) {
        e.preventDefault()
        setDialog('search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <UIContext value={ui}>
      <a href="#main" className="sr-only z-[80] rounded-full bg-ink px-5 py-3 font-semibold text-on-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4">Skip to content</a>
      <Navbar />
      <Outlet />
      <Footer />
      <CookieButton onOpen={() => setDialog('cookies')} />
      <SponsorModal open={dialog === 'sponsor'} onClose={close} />
      <SearchModal open={dialog === 'search'} onClose={close} />
      <CookieModal open={dialog === 'cookies'} onClose={close} />
      {/* Pages opened directly all share the key 'default', so tell them apart by address */}
      <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname : l.key)} />
    </UIContext>
  )
}

const router = createBrowserRouter([
  { path: '/admin/*', element: <Suspense fallback={null}><Admin /></Suspense> },
  {
    element: <Site />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/projects', element: <ProjectsPage /> },
      { path: '/projects/:slug', element: <ProjectPage /> },
      { path: '/advisors', element: <AdvisorsPage /> },
      { path: '/team', element: <TeamPage /> },
      { path: '/join', element: <JoinPage /> },
      { path: '/blog', element: <StoriesPage key="blog" kind="blog" /> },
      { path: '/blog/:slug', element: <StoryPage key="blog" kind="blog" /> },
      { path: '/news', element: <StoriesPage key="news" kind="news" /> },
      { path: '/news/:slug', element: <StoryPage key="news" kind="news" /> },
      { path: '/contact', element: <ContactPage /> },
      { path: '/sponsor', element: <SponsorPage /> },
      { path: '/gallery', element: <GalleryPage /> },
      ...siteContent.legal.map((page) => ({ path: page.href, element: <LegalPage page={page} /> })),
      { path: '*', element: <NotFound /> },
    ],
  },
])

export default function App() {
  return <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user"><RouterProvider router={router} /></MotionConfig></LazyMotion>
}
