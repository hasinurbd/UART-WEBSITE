/* Pictures and files from the dashboard. The browser has already shrunk the pictures. */
import { randomBytes } from 'node:crypto'
import { getContent } from './content.js'
import { first, Problem, query } from './db.js'

const MAX_MB = 4 // Vercel accepts requests up to 4.5 MB
const SHOWN = 'url, name, mime, bytes, width, height, author as by, created_at as added'
const starts = (...bytes) => (b) => bytes.every((x, i) => b[i] === x)
const says = (text, at) => (b) => b.subarray(at, at + text.length).toString('latin1') === text
// iPhone photos (HEIC) and AVIF pictures begin like an MP4 video does
const stillPicture = (b) => says('ftyp', 4)(b) && /^(hei[cxms]|hev[cxms]|mif1|msf1|avi[fs])/.test(b.subarray(8, 12).toString('latin1'))
// What a file is, judged by its contents and not by its name
const TYPES = [
  ['webp', 'image/webp', (b) => says('RIFF', 0)(b) && says('WEBP', 8)(b)],
  ['jpg', 'image/jpeg', starts(0xff, 0xd8, 0xff)],
  ['png', 'image/png', starts(0x89, 0x50, 0x4e, 0x47)],
  ['gif', 'image/gif', says('GIF8', 0)],
  ['mp4', 'video/mp4', (b) => says('ftyp', 4)(b) && !stillPicture(b)],
  ['webm', 'video/webm', starts(0x1a, 0x45, 0xdf, 0xa3)],
  ['pdf', 'application/pdf', says('%PDF-', 0)],
]

export async function storeUpload(form, author) {
  const file = form.get('file')
  if (!(file instanceof Blob)) throw new Problem('The upload was interrupted. Try again.')
  if (file.size > MAX_MB * 1024 * 1024) throw new Problem(`That file is larger than ${MAX_MB} MB. Put long videos on YouTube instead.`, 413)
  const bytes = Buffer.from(await file.arrayBuffer())
  if (stillPicture(bytes)) throw new Problem('This photo could not be converted. Save it as a JPG, then upload that.', 415)
  const [ending, mime] = TYPES.find(([, , fits]) => fits(bytes)) ?? []
  if (!mime) throw new Problem('Use a JPG, PNG, WebP or GIF picture, an MP4 or WebM video, or a PDF.', 415)

  const label = file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-|-$/g, '') || 'file'
  const url = `/uploads/${new Date().toISOString().slice(0, 7)}/${label}-${randomBytes(5).toString('hex')}.${ending}`
  const size = (key) => Math.min(20000, Number.parseInt(form.get(key), 10)) || null
  return first(`insert into media (url, name, mime, bytes, width, height, author, data) values ($1, $2, $3, $4, $5, $6, $7, $8) returning ${SHOWN}`, [url, file.name.slice(0, 120), mime, bytes.length, size('width'), size('height'), author, bytes])
}

export const library = () => query(`select ${SHOWN} from media order by created_at desc`)

export async function removeUpload(url) {
  if (JSON.stringify((await getContent()).content).includes(url)) throw new Problem('This file is used on the website. Replace it there first.', 409)
  if (!(await query('delete from media where url = $1 returning url', [url])).length) throw new Problem('That file is not in the library.', 404)
}

export async function sendUpload(req, path) {
  const file = await first('select mime, data from media where url = $1', [path])
  if (!file) return new Response('Not found', { status: 404 })
  const bytes = file.data
  const headers = { 'Content-Type': file.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' }
  // Safari only plays videos it can ask for piece by piece
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '') ?? []
  if (!from && !to) return new Response(bytes, { headers })
  const start = from ? Number(from) : Math.max(0, bytes.length - Number(to))
  const end = from && to ? Math.min(Number(to), bytes.length - 1) : bytes.length - 1
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${bytes.length}` } })
  return new Response(bytes.subarray(start, end + 1), { status: 206, headers: { ...headers, 'Content-Range': `bytes ${start}-${end}/${bytes.length}` } })
}
