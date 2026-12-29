/** Calls the PHP backend. Throws an Error whose message can be shown to the person. */
export async function api(path, { method = 'GET', body, form, csrf } = {}) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json' }), ...(csrf && { 'X-CSRF-Token': csrf }) },
      body: form ?? (body && JSON.stringify(body)),
    })
  } catch {
    throw new Error('The server could not be reached. Check your connection and try again.')
  }
  const json = res.headers.get('content-type')?.includes('json') ? await res.json().catch(() => null) : null
  if (!res.ok || !json) throw Object.assign(new Error(json?.error ?? 'The server is not answering properly right now. Try again in a minute.'), { status: res.status, details: json })
  return json
}

export const sendMessage = (message) => api('/messages', { method: 'POST', body: message })

/** Counts a page view. Sends the page address only: no cookie, no identifier. */
export function countVisit(path) {
  try {
    if (JSON.parse(localStorage.getItem('cookie-preferences'))?.analytics === false) return
  } catch { /* storage blocked: nothing was chosen */ }
  if (navigator.webdriver || navigator.doNotTrack === '1') return
  fetch('/api/visits', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ path }) }).catch(() => {})
}
