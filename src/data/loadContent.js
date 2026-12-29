/* Loads the content from the database before the page renders. If it is slow or down, the copy
   that comes with the code (siteData.json) is used, so the site always works. */
const TIMEOUT = 4000
const bundled = async () => (await import('./siteData.json')).default
let data

export const getData = () => data
export async function fallBack() { data = await bundled() }

export async function loadContent() {
  // Right after publishing, the editor's own browser asks for the new version by number
  let version = null
  try { version = localStorage.getItem('content-version') } catch { /* storage blocked */ }
  try {
    const res = await fetch(`/api/content${version ? `?v=${version}` : ''}`, { signal: AbortSignal.timeout(TIMEOUT) })
    if (res.ok && res.headers.get('content-type')?.includes('json')) data = await res.json()
  } catch { /* not reachable */ }
  if (!data) await fallBack()
}
