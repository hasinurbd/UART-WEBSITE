import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { api } from '../lib/api'

const Store = createContext(null)
export const useStore = () => useContext(Store)

export const slugify = (s = '') => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').slice(0, 70).replace(/^-|-$/g, '')
const keys = (path) => (Array.isArray(path) ? path : path.split('.'))
export const getIn = (o, path) => keys(path).reduce((v, k) => v?.[k], o)
export function setIn(o, path, value) {
  const [k, ...rest] = keys(path)
  const next = Array.isArray(o) ? [...o] : { ...o }
  next[k] = rest.length ? setIn(o[k], rest, value) : value
  return next
}

/** Where entries with their own page live, and which field names them. */
export const PAGED = [['projects_section.projects', 'name'], ['blog_section.posts', 'title'], ['news_and_blog', 'title'], ['legal_pages', 'title']]

/** Holds the signed-in person, the content being edited, and everything that talks to the backend. */
export function StoreProvider({ session, onSession, children }) {
  const [content, setContent] = useState(null)
  const [saved, setSaved] = useState(null) // the content as it is on the website
  const [status, setStatus] = useState({ kind: 'idle' }) // idle | saving | saved | error
  const [expired, setExpired] = useState(false)
  const version = useRef(0)
  const latest = useRef(null)
  // Signing in again brings a new token. It must not reload the content, or unsaved edits would go.
  const csrf = useRef(session.csrf)
  useEffect(() => { latest.current = content; csrf.current = session.csrf })

  const call = useCallback(async (path, options = {}) => {
    try {
      return await api(`/admin${path}`, { ...options, csrf: csrf.current })
    } catch (error) {
      if (error.status === 401) setExpired(true)
      throw error
    }
  }, [])

  /** Remembers the published version, so this browser skips copies of older ones. */
  const published = useCallback((v) => {
    version.current = v
    try { localStorage.setItem('content-version', v) } catch { /* storage blocked */ }
  }, [])

  const load = useCallback(async () => {
    const r = await call('/content')
    published(r.version)
    setContent(r.content)
    setSaved(r.content)
    setStatus({ kind: 'idle' })
  }, [call, published])
  useEffect(() => { load().catch((e) => setStatus({ kind: 'error', text: e.message })) }, [load])

  const update = useCallback((path, value) => {
    setContent((c) => setIn(c, path, typeof value === 'function' ? value(getIn(c, path)) : value))
    setStatus((s) => (s.kind === 'idle' ? s : { kind: 'idle' }))
  }, [])

  const dirty = content !== saved
  const save = useCallback(async () => {
    let next = latest.current
    // New entries without a page address get one from their title
    for (const [path, title] of PAGED) {
      getIn(next, path).forEach((x, i) => { if (!x.slug) next = setIn(next, `${path}.${i}.slug`, slugify(x[title])) })
    }
    setStatus({ kind: 'saving' })
    try {
      const r = await call('/content', { method: 'PUT', body: { content: next, version: version.current } })
      published(r.version)
      setSaved(next)
      // Keep anything typed while saving
      setContent((c) => (c === latest.current ? next : c))
      setStatus({ kind: 'saved' })
    } catch (error) {
      setStatus({ kind: 'error', text: error.message, conflict: error.status === 409 })
    }
  }, [call, published])

  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    if (status.kind !== 'saved') return
    const id = setTimeout(() => setStatus({ kind: 'idle' }), 4000)
    return () => clearTimeout(id)
  }, [status])

  const value = useMemo(() => ({
    session, onSession, content, saved, dirty, status, expired, setExpired, call, load, update, save,
    discard: () => { setContent(saved); setStatus({ kind: 'idle' }) },
  }), [session, onSession, content, saved, dirty, status, expired, call, load, update, save])
  return <Store value={value}>{children}</Store>
}
