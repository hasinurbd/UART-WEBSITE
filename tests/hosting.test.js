/* The server for hosts other than Vercel, and moving everything between databases. Needs `npm run build` first. */
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, before, test } from 'node:test'
import { promisify } from 'node:util'

const same = assert.deepEqual
const skip = !existsSync('dist/index.html') && 'run "npm run build" first'
const bare = { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: '', POSTGRES_URL: '', ADMIN_EMAIL: '', ADMIN_PASSWORD: '' }
const port = 20000 + Math.floor(Math.random() * 20000)
let server

/** Sends exactly what it is told, unlike fetch, which tidies addresses and unpacks answers. */
const ask = (path, headers = {}, method = 'GET') => new Promise((done, fail) => {
  request({ port, path, method, headers }, (res) => {
    const parts = []
    res.on('data', (d) => parts.push(d)).on('end', () => done({ status: res.statusCode, headers: res.headers, bytes: Buffer.concat(parts) }))
  }).on('error', fail).end()
})

before(async () => {
  if (skip) return
  server = spawn('node', ['server/start.js'], { env: { ...bare, PORT: port } })
  await new Promise((ready, fail) => { server.stdout.once('data', ready); server.once('exit', () => fail(new Error('The server did not start'))) })
})
after(() => server?.kill())

test('files are sent small, and kept by the browser', { skip }, async () => {
  const script = `/assets/${readdirSync('dist/assets').find((f) => f.endsWith('.js'))}`
  const plain = await ask(script)
  same([plain.status, plain.headers['content-type'], plain.headers['cache-control'], plain.headers['x-content-type-options']], [200, 'text/javascript; charset=utf-8', 'public, max-age=31536000, immutable', 'nosniff'])
  for (const how of ['br', 'gzip']) {
    const packed = await ask(script, { 'Accept-Encoding': how })
    same(packed.headers['content-encoding'], how)
    assert.ok(packed.bytes.length < plain.bytes.length / 2)
  }
  same((await ask(script, { 'If-None-Match': plain.headers.etag })).status, 304)
  const head = await ask(script, {}, 'HEAD')
  same([head.status, head.bytes.length], [200, 0])
})

test('videos can be asked for in pieces', { skip }, async () => {
  const video = '/media/site/hero.mp4'
  const { size } = statSync(`dist${video}`)
  const piece = await ask(video, { Range: 'bytes=10-19' })
  same([piece.status, piece.bytes.length, piece.headers['content-range']], [206, 10, `bytes 10-19/${size}`])
  same((await ask(video, { Range: 'bytes=-5' })).bytes.length, 5)
  same((await ask(video, { Range: `bytes=${size}-` })).status, 416)
  same((await ask(video)).bytes.length, size)
})

test('pages open, and nothing outside the website can be downloaded', { skip }, async () => {
  const home = await ask('/', { Host: 'example.org', 'X-Forwarded-Proto': 'https' })
  same([home.status, home.headers['x-frame-options'], home.headers['vercel-cdn-cache-control']], [200, 'SAMEORIGIN', undefined])
  assert.match(home.bytes.toString(), /<link rel="canonical" href="https:\/\/example\.org\/"/)
  same((await ask('/projects/raven-1-0')).status, 200)
  for (const path of ['/no-such-page', '/../package.json', '/..%2fpackage.json', '/%2e%2e/.env', '/assets/../../server/db.js', '/%zz', '/media/none.webp']) same([path, (await ask(path)).status], [path, 404])
  same((await ask('/', { Host: 'bad host' })).status, 400)
  same((await ask('/')).status, 200)
})

test('without a database the site works and the dashboard says what to add', { skip }, async () => {
  same((await ask('/api/content')).status, 200)
  same(JSON.parse((await ask('/api/session')).bytes), { user: null, csrf: null, missing: ['database', 'login'], vercel: false })
})

test('a backup fills a new database, and only a new one', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'uart-'))
  const kept = new Set(existsSync('backups') ? readdirSync('backups') : [])
  const run = (args, data) => promisify(execFile)('node', args, { env: { ...bare, UART_DATA_DIR: join(folder, data) } })
  const sql = (data, code) => run(['--input-type=module', '-e', `import { query } from './server/db.js'; ${code}; process.exit()`], data)
  let made
  try {
    await sql('old', `
      await query("insert into users (name, username, password_hash) values ('Lead', 'lead@example.com', 'a:b')")
      for (const n of [1, 2]) await query("insert into content_versions (content, author) values ($1::text::json, 'Lead')", [JSON.stringify({ n, text: "it's ড্রোন" })])
      await query("insert into messages (type, fields, read) values ('contact', '{}', true)")
      await query("insert into media (url, name, mime, bytes, author, data) values ('/uploads/a.png', 'a', 'image/png', 4, 'Lead', $1)", [Buffer.from([0, 255, 10, 92])])`)
    await run(['server/move.js', 'backup'], 'old')
    made = readdirSync('backups').find((f) => !kept.has(f))
    same(statSync(`backups/${made}`).mode & 0o777, 0o600)
    assert.match((await run(['server/move.js', 'restore', `backups/${made}`], 'new')).stdout, /2 saved versions, 1 uploads, 1 messages, 1 accounts/)
    const { stdout } = await sql('new', `
      await query("insert into content_versions (content, author) values ('{}', 'Lead')")
      const [a, b, c] = [await query('select id, content from content_versions order by id'), await query('select data from media'), await query('select read, username from messages, users')]
      console.log(JSON.stringify([a.map((x) => x.id), a[1].content.text, [...b[0].data], c[0]]))`)
    same(JSON.parse(stdout), [[1, 2, 3], "it's ড্রোন", [0, 255, 10, 92], { read: true, username: 'lead@example.com' }])
    await assert.rejects(run(['server/move.js', 'restore', `backups/${made}`], 'new'), /nothing was changed/)
  } finally {
    rmSync(folder, { recursive: true, force: true })
    if (made) rmSync(`backups/${made}`)
  }
})
