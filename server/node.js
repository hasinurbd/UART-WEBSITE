/* Runs the backend inside Node's own web server: on hosts other than Vercel, on your computer and in the tests. */
import { handle } from './app.js'
import { pack, readable } from './compress.js'

const MAX_BODY = 12_000_000 // uploads and saves have their own, lower limits

async function read(req) {
  const parts = []
  let size = 0
  for await (const part of req) {
    size += part.length
    if (size > MAX_BODY) return null
    parts.push(part)
  }
  return Buffer.concat(parts)
}

const near = (ip) => !ip || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|::1$|f[cd])/.test(ip)

/** The visitor's address. A web server in front of this one adds it as the last entry of X-Forwarded-For;
    anything before that could be made up. CLIENT_IP_HEADER names another header, for hosts that use one. */
function visitorAddress(req) {
  const direct = (req.socket.remoteAddress ?? '').replace(/^::ffff:/, '')
  const named = process.env.CLIENT_IP_HEADER && req.headers[process.env.CLIENT_IP_HEADER.toLowerCase()]
  return String(named || (near(direct) && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || direct)
}

export async function listener(req, res) {
  const headers = new Headers(Object.entries(req.headers).filter(([k]) => !k.startsWith(':')).map(([k, v]) => [k, String(v)]))
  headers.set('x-real-ip', visitorAddress(req))
  for (const name of ['x-forwarded-proto', 'x-forwarded-host']) if (headers.has(name)) headers.set(name, headers.get(name).split(',')[0].trim())

  let url
  try { url = new URL(`http://${req.headers.host}${req.originalUrl ?? req.url}`) } catch { return res.writeHead(400).end() }
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await read(req)
  if (body === null) return res.writeHead(413, { Connection: 'close', 'Content-Type': 'application/json' }).end('{"error":"That is too long to send."}')

  const answer = await handle(new Request(url, { method: req.method, headers, body }))
  let bytes = Buffer.from(await answer.arrayBuffer())
  const out = Object.fromEntries(answer.headers)
  delete out['vercel-cdn-cache-control']
  const how = answer.status === 200 && readable(out['content-type'], bytes.length, req.headers['accept-encoding'])
  if (how) {
    bytes = await pack(bytes, how)
    Object.assign(out, { 'content-encoding': how, vary: 'Accept-Encoding' })
  }
  res.writeHead(answer.status, out)
  res.end(req.method === 'HEAD' ? undefined : bytes)
}
