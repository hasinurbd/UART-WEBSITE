/* Loads content from the backend before the page renders. If there is no backend, or it is
   slow or down, the copy bundled in siteData.json is used, so the site always works. */
import bundledData from './siteData.json'

export { bundledData }

const TIMEOUT = 2500
let data = bundledData
export const getData = () => data

export async function loadContent() {
  try {
    const res = await fetch('/api/content', { signal: AbortSignal.timeout(TIMEOUT) })
    if (res.ok && res.headers.get('content-type')?.includes('json')) data = await res.json()
  } catch { /* no backend reachable: keep the bundled content */ }
}
