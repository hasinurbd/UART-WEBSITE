import { createContext, useContext } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'

/** { open(dialog) } where dialog is 'sponsor' | 'cookies' | 'search' */
export const UIContext = createContext({})
export const useUI = () => useContext(UIContext)

/** True inside a standalone page, where the first section heading is the page's h1. */
export const PageContext = createContext(false)

const DIALOGS = { '/sponsor': 'sponsor', '#cookies': 'cookies' }

/** One link for everything: pages, sections ('/#team'), dialogs, mail, phone and other sites. */
export function SmartLink({ href = '/', page = false, onClick, children, ...rest }) {
  const { open } = useUI()
  const { pathname } = useLocation()
  const navigate = useNavigate()

  if (DIALOGS[href] && open && !page) {
    return <button type="button" aria-haspopup="dialog" onClick={(e) => { onClick?.(e); open(DIALOGS[href]) }} {...rest}>{children}</button>
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(href)) {
    return <a href={href} onClick={onClick} {...(/^https?:/.test(href) && { target: '_blank', rel: 'noreferrer' })} {...rest}>{children}</a>
  }
  const [path, id] = href.split('#')
  const glide = (e) => {
    onClick?.(e)
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || (path || pathname) !== pathname) return
    // Already on this page: glide there instead of reloading the view
    const target = id && id !== 'top' ? document.getElementById(id) : document.documentElement
    if (!target) return
    e.preventDefault()
    if (id) navigate(`#${id}`, { preventScrollReset: true, replace: true })
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.scrollIntoView({ behavior: still ? 'auto' : 'smooth' })
  }
  return <Link to={href} viewTransition onClick={glide} {...rest}>{children}</Link>
}
