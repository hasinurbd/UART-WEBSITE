/* The backend: one function that turns a request into a response. */
import { addUser, changePassword, limit, logIn, logOut, people, removeUser, requireUser, sessionInfo, visitor } from './auth.js'
import { fromHistory, getContent, history, saveContent } from './content.js'
import { sendPage } from './pages.js'
import { connected, first, getSetting, Problem, query, setSetting } from './db.js'
import { library, removeUpload, sendUpload, storeUpload } from './uploads.js'

const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } })

export async function handle(req) {
  const url = new URL(req.url)
  // On Vercel, vercel.json passes the address the visitor asked for as ?path=
  const path = `/${(url.searchParams.get('path') ?? url.pathname).split('/').filter(Boolean).join('/')}`
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? url.host
  try {
    if (path.startsWith('/uploads/')) return await sendUpload(req, path)
    if (!/^\/api(\/|$)/.test(path)) return await sendPage(path, `${req.headers.get('x-forwarded-proto') ?? url.protocol.slice(0, -1)}://${host}`)
    // Browsers name the page a request came from. Changes asked for by another website are refused.
    const origin = req.headers.get('origin')
    if (!['GET', 'HEAD'].includes(req.method) && origin && URL.parse(origin)?.host !== host) throw new Problem('This request came from another website.', 403)
    return await api(req, req.method === 'HEAD' ? 'GET' : req.method, path.slice(5).split('/'))
  } catch (error) {
    if (error instanceof Problem) return json({ error: error.message, ...error.extra }, error.status)
    console.error('UART site:', error)
    return json({ error: 'Something went wrong on the server. Its log has the details.' }, 500)
  }
}

async function api(req, method, [what, ...rest]) {
  if (what === 'admin') return admin(req, method, ...rest)
  switch (`${method} ${what}`) {
    case 'GET content': return sendContent(req)
    case 'POST messages': return receiveMessage(req)
    case 'POST visits': return countVisit(req)
    case 'GET session': return json(await sessionInfo(req))
    case 'POST login': return signedIn(await logIn(req, await body(req)))
    case 'POST logout': return json({ ok: true }, 200, { 'Set-Cookie': await logOut(req) })
    default: throw new Problem('There is nothing at this address.', 404)
  }
}

const signedIn = ({ info, cookie }) => json(info, 200, { 'Set-Cookie': cookie })

async function body(req, max = 65_536) {
  const text = await req.text()
  if (text.length > max) throw new Problem('That is too long to send.', 413)
  let data
  try { data = JSON.parse(text) } catch { /* answered below */ }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) throw new Problem('The request could not be read.')
  return data
}
const text = (value, max = 160) => (typeof value === 'string' ? value.replaceAll('\0', '').trim().slice(0, max) : '')

/* ------------------------------------------------------------------- public */

async function sendContent(req) {
  const { version, content } = await getContent()
  const key = connected ? await getSetting('google_maps_api_key') : ''
  // Vercel keeps a copy for a few seconds and refreshes it in the background, so the database gets little work
  const headers = { ETag: `"${version}-${process.env.VERCEL_DEPLOYMENT_ID ?? process.env.UART_BUILD ?? 'local'}-${key.slice(-6)}"`, 'Cache-Control': 'no-cache', 'Vercel-CDN-Cache-Control': 'max-age=10, stale-while-revalidate=86400' }
  if (req.headers.get('if-none-match')?.includes(headers.ETag)) return new Response(null, { status: 304, headers })
  return json({ ...content, integrations: { google_maps_api_key: key } }, 200, headers)
}

const FORMS = {
  contact: ['name', 'email', 'subject', 'message'],
  join: ['first_name', 'last_name', 'email', 'department', 'team', 'message'],
  sponsor: ['name', 'email', 'organization', 'level', 'message'],
}

async function receiveMessage(req) {
  const data = await body(req)
  if (!Object.hasOwn(FORMS, data.type)) throw new Problem('The form could not be read.')
  if (data.type === 'join' && !(await getContent()).content.join_section.accepting) throw new Problem('Applications are closed right now.', 409)
  const fields = Object.fromEntries(FORMS[data.type].map((f) => [f, text(data[f], f === 'message' ? 4000 : 160)]))
  if (Object.values(fields).includes('')) throw new Problem('Fill in every field.', 422)
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(fields.email)) throw new Problem('Check the email address.', 422)
  if (text(data.website)) return json({ ok: true }) // a bot filled in the hidden field
  await limit(`message:${await visitor(req)}`, 5, 3600, 'You have sent several messages already. Try again in an hour.')
  await query('insert into messages (type, fields) values ($1, $2::text::json)', [data.type, JSON.stringify(fields)])
  return json({ ok: true }, 201)
}

/** Adds one to today's count for a page. Nothing about the visitor is kept. */
async function countVisit(req) {
  const page = text((await body(req, 1000)).path, 120)
  if (!/^\/[a-z0-9/-]*$/.test(page) || page.startsWith('/admin') || /bot|crawl|spider|preview|monitor/i.test(req.headers.get('user-agent') ?? 'bot')) return json({ ok: true })
  await limit(`visit:${await visitor(req)}`, 200, 3600, 'Too many requests.')
  await query('insert into visits values (current_date, $1, 1) on conflict (day, page) do update set count = visits.count + 1', [page])
  return json({ ok: true })
}

/* ---------------------------------------------------------------- dashboard */

async function admin(req, method, what, id) {
  const user = await requireUser(req)
  switch (`${method} ${what}`) {
    case 'GET overview': return json(await overview())
    case 'GET content': return json(await getContent())
    case 'PUT content': {
      const { content, version } = await body(req, 4_000_000)
      if (typeof content !== 'object' || !Number.isInteger(version)) throw new Problem('The changes could not be read.')
      return json({ version: await saveContent(content, version, user.name) })
    }
    case 'GET history': return json({ versions: await history() })
    case 'POST history': return json({ version: await saveContent(await fromHistory(id), null, user.name, 'Restored an earlier version') })
    case 'GET media': return json({ media: await library() })
    case 'POST media': return json(await storeUpload(await req.formData().catch(() => { throw new Problem('The upload was interrupted. Try again.') }), user.name), 201)
    case 'DELETE media': await removeUpload(text((await body(req)).url, 300)); return json({ ok: true })
    case 'GET messages': return json({ messages: await query(`${MESSAGES} limit 2000`) })
    case 'PATCH messages': return changed(await query('update messages set read = $2 where id::text = $1 returning id', [id ?? '', (await body(req)).read !== false]))
    case 'DELETE messages': return changed(await query('delete from messages where id::text = $1 returning id', [id ?? '']))
    case 'GET settings': return json({ google_maps_api_key: await getSetting('google_maps_api_key') })
    case 'PUT settings': {
      const key = text((await body(req)).google_maps_api_key, 100)
      if (key && !/^[\w-]{20,100}$/.test(key)) throw new Problem('That does not look like a Google Maps key. It should be one long word, usually starting with AIza.')
      await setSetting('google_maps_api_key', key)
      return json({ google_maps_api_key: key })
    }
    case 'GET users': return json({ users: await people() })
    case 'POST users': await addUser(await body(req)); return json({ users: await people() }, 201)
    case 'DELETE users': await removeUser(id, user); return json({ users: await people() })
    case 'PUT password': return signedIn(await changePassword(req, user, await body(req)))
    default: throw new Problem('There is nothing at this address.', 404)
  }
}

const MESSAGES = 'select id, type, fields, read, created_at as at from messages order by created_at desc'
const changed = (rows) => {
  if (!rows.length) throw new Problem('That message was already deleted.', 404)
  return json({ ok: true })
}

async function overview() {
  await query("delete from visits where day < current_date - 90")
  const [numbers, messages, visits, [saved]] = await Promise.all([
    first(`select current_date::text as today,
      (select count(*)::int from messages where not read) as unread,
      (select count(*)::int from media) as files,
      (select coalesce(sum(bytes), 0)::int from media) as bytes`),
    query(`${MESSAGES} limit 4`),
    query('select day::text, json_object_agg(page, count) as pages from visits group by day order by day'),
    history(),
  ])
  return {
    unread: numbers.unread,
    messages,
    visits: Object.fromEntries(visits.map((v) => [v.day, v.pages])),
    today: numbers.today,
    saved: saved ? { by: saved.by, at: saved.at } : null,
    uploads: { count: numbers.files, bytes: numbers.bytes },
  }
}
