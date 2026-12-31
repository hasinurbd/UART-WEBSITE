/* The website on any host that runs Node.js, except Vercel: a private server, cPanel, Render, Railway…
   Run `npm run build` once, then `npm start`. HOSTING.md has the steps for each kind of host. */
import { createHash } from 'node:crypto'
import { createReadStream, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pack, readable } from './compress.js'
import { loadSettings } from './settings.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const DIST = join(ROOT, 'dist')
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', txt: 'text/plain; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', mp4: 'video/mp4', webm: 'video/webm', woff2: 'font/woff2', pdf: 'application/pdf' }

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('The website has not been built yet. Run "npm run build" first.')
  process.exit(1)
}
loadSettings(ROOT)
process.env.UART_SERVER = '1'
process.env.UART_BUILD = createHash('sha256').update(readFileSync(join(DIST, 'index.html'))).digest('hex').slice(0, 12)

// Every finished file, listed once. Only what is on this list can be downloaded.
const files = new Map(readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => {
  const path = join(f.parentPath, f.name)
  const { size, mtimeMs } = statSync(path)
  return [path.slice(DIST.length).split(sep).join('/'), { path, size, type: TYPES[extname(path).slice(1)] ?? 'application/octet-stream', etag: `"${size.toString(36)}-${Math.trunc(mtimeMs).toString(36)}"` }]
}))
// The same security and caching rules as on Vercel
const rules = JSON.parse(readFileSync(join(ROOT, 'vercel.json'))).headers.map((r) => [new RegExp(`^${r.source}$`), r.headers])

const packed = new Map()
/** A text file, compressed the first time someone asks for it. */
function small(file, how) {
  const key = how + file.path
  if (!packed.has(key)) packed.set(key, pack(readFileSync(file.path), how, true))
  return packed.get(key)
}

async function sendFile(req, res, file) {
  res.setHeader('ETag', file.etag)
  res.setHeader('Content-Type', file.type)
  if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache')
  if (req.headers['if-none-match']?.includes(file.etag)) return res.writeHead(304).end()

  const how = readable(file.type, file.size, req.headers['accept-encoding'])
  if (how) {
    const body = await small(file, how)
    res.writeHead(200, { 'Content-Encoding': how, Vary: 'Accept-Encoding', 'Content-Length': body.length })
    return res.end(req.method === 'HEAD' ? undefined : body)
  }
  // Safari only plays videos it can ask for piece by piece
  res.setHeader('Accept-Ranges', 'bytes')
  let [start, end] = [0, file.size - 1]
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '') ?? []
  if (from || to) {
    start = from ? Number(from) : Math.max(0, file.size - Number(to))
    end = from && to ? Math.min(Number(to), end) : end
    if (start > end) return res.writeHead(416, { 'Content-Range': `bytes */${file.size}` }).end()
    res.setHeader('Content-Range', `bytes ${start}-${end}/${file.size}`)
    res.statusCode = 206
  }
  res.setHeader('Content-Length', Math.max(0, end - start + 1))
  if (req.method === 'HEAD' || !file.size) return res.end()
  createReadStream(file.path, { start, end }).on('error', () => res.destroy()).pipe(res)
}

const backend = import('./node.js')
const server = createServer(async (req, res) => {
  try {
    let path = '/'
    try { path = decodeURIComponent(req.url.split('?')[0]) } catch { /* not an address of ours: the backend says so */ }
    for (const [fits, headers] of rules) if (fits.test(path)) for (const h of headers) res.setHeader(h.key, h.value)
    const file = ['GET', 'HEAD'].includes(req.method) && files.get(path)
    if (file) return await sendFile(req, res, file)
    res.removeHeader('Cache-Control') // the backend sets its own
    await (await backend).listener(req, res)
  } catch (error) {
    console.error('UART site:', error)
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' })
    res.end('Something went wrong on the server. Its log has the details.')
  }
})

const port = process.env.PORT || 3000 // some hosts give a socket path instead of a number
server.listen(port, () => console.log(`UART website is running on ${/^\d+$/.test(port) ? `http://localhost:${port}` : port}`))
for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => { server.close(() => process.exit(0)); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref() })
