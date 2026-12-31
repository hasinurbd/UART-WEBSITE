/* Talks to the backend the way a browser does, starting from an empty database.
   `npm test` uses the PostgreSQL built into Node. Set TEST_DATABASE_URL to use a real server. */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { after, before, test } from 'node:test'
import seed from '../src/data/siteData.json' with { type: 'json' }

delete process.env.VERCEL
if (process.env.TEST_DATABASE_URL) process.env.DATABASE_URL = process.env.TEST_DATABASE_URL
else { delete process.env.DATABASE_URL; delete process.env.POSTGRES_URL }
Object.assign(process.env, { UART_DATA_DIR: 'memory://', ADMIN_EMAIL: 'Lead@example.com', ADMIN_PASSWORD: 'correct horse 42' })

const same = assert.deepEqual
const cookies = {}
const tokens = {}
let server, base, query

before(async () => {
  ({ query } = await import('../server/db.js'))
  const { listener } = await import('../server/node.js')
  if (process.env.TEST_DATABASE_URL) {
    await query('select 1')
    for (const t of ['sessions', 'users', 'content_versions', 'messages', 'media', 'visits', 'settings', 'attempts']) await query(`delete from ${t}`)
  }
  server = createServer(listener)
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready))
  base = `http://127.0.0.1:${server.address().port}`
})
after(() => { server.close(); setTimeout(() => process.exit(), 200) })

async function call(method, path, body, { who = 'lead', headers = {} } = {}) {
  const form = body instanceof FormData
  const res = await fetch(base + path, {
    method,
    headers: { 'User-Agent': 'Mozilla/5.0 test', ...(body && !form && { 'Content-Type': 'application/json' }), ...(cookies[who] && { Cookie: cookies[who] }), ...(tokens[who] && { 'X-CSRF-Token': tokens[who] }), ...headers },
    body: form ? body : body && JSON.stringify(body),
  })
  const cookie = res.headers.get('set-cookie')
  if (cookie) cookies[who] = cookie.split(';')[0]
  const bytes = Buffer.from(await res.arrayBuffer())
  const text = bytes.toString()
  let json = null
  try { json = JSON.parse(text) } catch { /* a page or picture */ }
  if (json?.csrf) tokens[who] = json.csrf
  return { status: res.status, headers: res.headers, bytes, text, json }
}
const status = async (...args) => (await call(...args)).status
const logIn = (username, password, who) => call('POST', '/api/login', { username, password }, { who })
async function edit(change) {
  const { content, version } = (await call('GET', '/api/admin/content')).json
  change(content)
  return call('PUT', '/api/admin/content', { content, version })
}
const home = async () => (await call('GET', '/api/content')).json
const upload = (name, bytes, extra = {}) => {
  const form = new FormData()
  form.append('file', new Blob([bytes], { type: 'image/jpeg' }), name)
  for (const [k, v] of Object.entries(extra)) form.append(k, v)
  return call('POST', '/api/admin/media', form)
}

test('visitors get the built-in content', async () => {
  const r = await call('GET', '/api/content')
  same(r.status, 200)
  same(r.json.site_meta, seed.site_meta)
  same(await status('GET', '/api/content', null, { headers: { 'If-None-Match': r.headers.get('etag') } }), 304)
})

test('the dashboard is closed until someone signs in', async () => {
  for (const x of ['GET overview', 'GET content', 'PUT content', 'GET messages', 'POST media', 'GET users', 'PUT settings', 'GET history']) {
    const [method, path] = x.split(' ')
    same(await status(method, `/api/admin/${path}`, method === 'GET' ? null : {}), 401, x)
  }
})

test('the first account comes from the server settings', async () => {
  same((await call('GET', '/api/session')).json.missing, [])
  same((await logIn('lead@example.com', 'wrong', 'nobody')).status, 401)
  same((await logIn('other@example.com', 'correct horse 42', 'nobody')).status, 401)
  const r = await logIn('LEAD@example.com', 'correct horse 42')
  same(r.status, 200)
  same(r.json.user.username, 'lead@example.com')
  assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/)
  same((await call('GET', '/api/session')).json.user.name, 'lead')
})

test('requests need the page token and must come from this site', async () => {
  same(await status('PUT', '/api/admin/settings', { google_maps_api_key: '' }, { headers: { 'X-CSRF-Token': 'wrong' } }), 403)
  same(await status('PUT', '/api/admin/settings', { google_maps_api_key: '' }, { headers: { Origin: 'https://evil.example' } }), 403)
  same(await status('PUT', '/api/admin/settings', { google_maps_api_key: '' }, { headers: { Origin: base } }), 200)
})

test('an edit shows up on the website, in any language, with its order kept', async () => {
  same((await edit((c) => { c.hero_section.headline = 'Hello বাংলাদেশ'; c.projects_section.projects[0].specs = { Zeta: '1', Alpha: '2' } })).status, 200)
  const c = await home()
  same(c.hero_section.headline, 'Hello বাংলাদেশ')
  same(Object.keys(c.projects_section.projects[0].specs), ['Zeta', 'Alpha'])
})

test('two people editing at once do not overwrite each other', async () => {
  const old = (await call('GET', '/api/admin/content')).json
  await edit((c) => { c.hero_section.headline = 'First' })
  same(await status('PUT', '/api/admin/content', old), 409)
  same((await home()).hero_section.headline, 'First')
  const now = (await call('GET', '/api/admin/content')).json
  const both = await Promise.all([status('PUT', '/api/admin/content', now), status('PUT', '/api/admin/content', now)])
  same(both.sort(), [200, 409])
})

test('content that would break the site is refused', async () => {
  const bad = {
    'missing part': (c) => { delete c.team_section },
    'wrong kind': (c) => { c.hero_section.stats = 'none' },
    'script address': (c) => { c.contact_info.maps_url = 'javascript:alert(1)' },
    'script picture': (c) => { c.hero_section.hero_image = 'data:text/html,x' },
    'nothing in vision': (c) => { c.vision_section.items = [] },
    'bad page address': (c) => { c.blog_section.posts[0].slug = 'Has Spaces' },
    'same page address': (c) => { c.news_and_blog[1].slug = c.news_and_blog[0].slug },
  }
  for (const [what, change] of Object.entries(bad)) same((await edit(change)).status, 422, what)
  same((await edit((c) => { c.projects_section.projects[1].gallery = []; c.timeline_section.items = [] })).status, 200, 'empty lists')
})

test('content saved by an older site gets the new fields', async () => {
  const { content } = (await call('GET', '/api/admin/content')).json
  delete content.gallery_section
  delete content.sponsors_section.proposal
  delete content.blog_section.posts[0].video
  await query('insert into content_versions (content, author) values ($1::text::json, $2)', [JSON.stringify(content), 'Old site'])
  const c = await home()
  same(c.gallery_section, seed.gallery_section)
  same(c.sponsors_section.proposal, seed.sponsors_section.proposal)
  same(c.blog_section.posts[0].video, { title: '', url: '', poster: '' })
})

test('an earlier version can be restored', async () => {
  const { versions } = (await call('GET', '/api/admin/history')).json
  const oldest = versions.at(-1)
  same(oldest.note, 'Original content')
  same(await status('POST', `/api/admin/history/${oldest.id}`, {}), 200)
  same((await home()).hero_section.headline, seed.hero_section.headline)
  same(await status('POST', '/api/admin/history/nope', {}), 404)
})

test('pictures are stored, renamed and served', async () => {
  const webp = Buffer.concat([Buffer.from('RIFF\0\0\0\0WEBP', 'latin1'), Buffer.alloc(900_000, 7)])
  const r = await upload('../../My Photo.php.jpg', webp, { width: 2000, height: 1000 })
  same(r.status, 201)
  assert.match(r.json.url, /^\/uploads\/\d{4}-\d\d\/my-photo-php-[a-f0-9]{10}\.webp$/)
  same([r.json.width, r.json.height, r.json.by], [2000, 1000, 'lead'])
  const got = await call('GET', r.json.url)
  same([got.status, got.headers.get('content-type'), got.bytes.equals(webp)], [200, 'image/webp', true])
  const part = await call('GET', r.json.url, null, { headers: { Range: 'bytes=8-11' } })
  same([part.status, part.text, part.headers.get('content-range')], [206, 'WEBP', `bytes 8-11/${webp.length}`])
  await edit((c) => { c.who_we_are_section.image = r.json.url })
  same(await status('DELETE', '/api/admin/media', { url: r.json.url }), 409, 'in use')
  await edit((c) => { c.who_we_are_section.image = '' })
  same(await status('DELETE', '/api/admin/media', { url: r.json.url }), 200)
  same(await status('GET', r.json.url), 404)
})

test('other files are refused, whatever they are called', async () => {
  for (const [name, text] of Object.entries({ 'x.jpg': '<?php echo 1;', 'x.svg': '<svg xmlns="http://www.w3.org/2000/svg"/>', 'x.html': '<!doctype html>' })) same((await upload(name, text)).status, 415, name)
  // An iPhone photo begins like an MP4 video does
  for (const brand of ['heic', 'mif1', 'avif']) same((await upload('IMG_3080.HEIC', Buffer.from(`\0\0\0\x28ftyp${brand}`))).status, 415, brand)
  same((await upload('clip.mp4', Buffer.from('\0\0\0\x20ftypisom'))).json.mime, 'video/mp4')
  same((await upload('big.jpg', Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(4.2 * 1024 * 1024)]))).status, 413)
})

test('messages reach the inbox; bots and floods do not', async () => {
  const ok = { type: 'sponsor', name: 'Rahim', email: 'rahim@example.com', organization: 'Acme', level: 'Titanium', message: 'Hello\nthere' }
  const guest = { who: 'guest' }
  same(await status('POST', '/api/messages', { ...ok, email: 'nope' }, guest), 422)
  same(await status('POST', '/api/messages', { ...ok, message: '' }, guest), 422)
  same(await status('POST', '/api/messages', { ...ok, type: 'other' }, guest), 400)
  same(await status('POST', '/api/messages', { ...ok, website: 'spam' }, guest), 200)
  for (let i = 0; i < 5; i++) same(await status('POST', '/api/messages', ok, guest), 201)
  same(await status('POST', '/api/messages', ok, guest), 429)
  const { messages } = (await call('GET', '/api/admin/messages')).json
  same(messages.length, 5)
  same(messages[0].fields.level, 'Titanium')
  same(await status('PATCH', `/api/admin/messages/${messages[0].id}`, { read: true }), 200)
  same(await status('DELETE', `/api/admin/messages/${messages[1].id}`, {}), 200)
  same(await status('DELETE', `/api/admin/messages/${messages[1].id}`, {}), 404)
  same((await call('GET', '/api/admin/overview')).json.unread, 3)
})

test('visits are counted per page', async () => {
  for (const path of ['/', '/', '/team', '/admin/x', '/<script>']) await call('POST', '/api/visits', { path }, { who: 'guest' })
  const { visits, today } = (await call('GET', '/api/admin/overview')).json
  same(visits, { [today]: { '/': 2, '/team': 1 } })
})

test('each page is served with its own title, and unknown ones as 404', async () => {
  const p = seed.projects_section.projects[0]
  const r = await call('GET', `/projects/${p.slug}`)
  same(r.status, 200)
  assert.ok(r.text.includes(`<title>${p.name} | UART</title>`) && r.text.includes(`${p.image}"`))
  same(await status('GET', '/blog/nope'), 404)
  same(await status('GET', '/admin/blog'), 200)
  same(await status('GET', '/media/nope.webp'), 404)
  assert.ok((await call('GET', '/sitemap.xml')).text.includes(`/projects/${p.slug}</loc>`))
  await edit((c) => { c.projects_section.projects[0].name = '"><script>alert(1)</script>$1' })
  assert.ok(!(await call('GET', `/projects/${p.slug}`)).text.includes('<script>alert'))
  await edit((c) => { c.projects_section.projects[0].name = p.name })
})

test('accounts: add, sign in, change password, remove', async () => {
  const second = { name: 'Second', username: 'second@example.com', password: 'another good one' }
  same(await status('POST', '/api/admin/users', { ...second, password: 'short' }), 400)
  same(await status('POST', '/api/admin/users', second), 201)
  same(await status('POST', '/api/admin/users', { ...second, username: 'SECOND@example.com' }), 409)
  same((await logIn('Second@example.com', second.password, 'second')).status, 200)
  same(await status('GET', '/api/admin/overview', null, { who: 'second' }), 200)
  await logIn('lead@example.com', 'correct horse 42', 'other device')
  same(await status('PUT', '/api/admin/password', { current: 'nope', password: 'brand new password' }), 403)
  same(await status('PUT', '/api/admin/password', { current: 'correct horse 42', password: 'brand new password' }), 200)
  same(await status('GET', '/api/admin/overview'), 200)
  same(await status('GET', '/api/admin/overview', null, { who: 'other device' }), 401)
  same((await logIn('lead@example.com', 'correct horse 42', 'thief')).status, 401, 'the replaced password')
  const { users } = (await call('GET', '/api/admin/users')).json
  assert.ok(!JSON.stringify(users).includes('hash'))
  same(await status('DELETE', `/api/admin/users/${users[0].id}`, {}), 400, 'removing yourself')
  same(await status('DELETE', `/api/admin/users/${users[1].id}`, {}), 200)
  same(await status('GET', '/api/admin/overview', null, { who: 'second' }), 401, 'removed account')
})

test('a new ADMIN_PASSWORD in the server settings resets a forgotten one', async () => {
  process.env.ADMIN_PASSWORD = 'set again in vercel'
  same((await logIn('lead@example.com', 'set again in vercel')).status, 200)
  same((await logIn('lead@example.com', 'brand new password', 'thief')).status, 401)
})

test('the maps key is saved and checked', async () => {
  same(await status('PUT', '/api/admin/settings', { google_maps_api_key: 'x"><script>' }), 400)
  same(await status('PUT', '/api/admin/settings', { google_maps_api_key: 'test_key_test_key_test_key' }), 200)
  same((await home()).integrations.google_maps_api_key, 'test_key_test_key_test_key')
})

test('guessing passwords is slowed down, and signing out works', async () => {
  same(await status('POST', '/api/logout', {}), 200)
  same(await status('GET', '/api/admin/overview'), 401)
  for (let i = 0; i < 8; i++) await logIn('lead@example.com', 'guess', 'thief')
  same((await logIn('lead@example.com', 'set again in vercel', 'thief')).status, 429)
})

test('a saved login lasts 30 days, also after changing the password', async () => {
  const days = (res) => Number(/Max-Age=(\d+)/.exec(res.headers.get('set-cookie'))[1]) / 86400
  const lead = { username: 'lead@example.com', password: 'set again in vercel' }
  await query('delete from attempts')
  same(days(await call('POST', '/api/login', lead, { who: 'saver' })), 1 / 3)
  same(days(await call('PUT', '/api/admin/password', { current: lead.password, password: 'short stay 4711' }, { who: 'saver' })), 1 / 3)
  same(days(await call('POST', '/api/login', { ...lead, password: 'short stay 4711', save: true }, { who: 'saver' })), 30)
  same(days(await call('PUT', '/api/admin/password', { current: 'short stay 4711', password: 'long stay 47110' }, { who: 'saver' })), 30)
  const [{ left }] = await query("select max(extract(day from expires_at - now()))::int as left from sessions")
  same(left, 29)
})
