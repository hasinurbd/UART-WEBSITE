/* Runs the backend inside Node's own web server: used by Vite on your computer and by the tests. */
import { Readable } from 'node:stream'
import { handle } from './app.js'

export async function listener(req, res) {
  const headers = new Headers(Object.entries(req.headers).filter(([k]) => !k.startsWith(':')).map(([k, v]) => [k, String(v)]))
  headers.set('x-real-ip', req.socket.remoteAddress ?? '')
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : Readable.toWeb(req)
  const answer = await handle(new Request(`http://${req.headers.host}${req.originalUrl ?? req.url}`, { method: req.method, headers, body, duplex: 'half' }))
  res.writeHead(answer.status, Object.fromEntries(answer.headers))
  res.end(req.method === 'HEAD' ? undefined : Buffer.from(await answer.arrayBuffer()))
}
