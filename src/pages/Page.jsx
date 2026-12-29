import { useEffect } from 'react'
import { siteContent } from '../data/siteContent'
import { PageContext } from '../lib/ui'

/** Sets the browser title and description for the current page. */
export function useMeta(title, description) {
  useEffect(() => {
    const { meta, brand } = siteContent
    document.title = title ? `${title} | ${brand.name}` : meta.title
    let tag = document.querySelector('meta[name="description"]')
    if (!tag) document.head.append((tag = Object.assign(document.createElement('meta'), { name: 'description' })))
    tag.content = description || meta.description
  }, [title, description])
}

/** Frame for a standalone page: clears the floating header and marks its first heading as the h1. */
export default function Page({ title, description, className = 'pt-36 md:pt-44', children }) {
  useMeta(title, description)
  return <PageContext value><main id="main" className={`min-h-svh overflow-x-clip ${className}`}>{children}</main></PageContext>
}
