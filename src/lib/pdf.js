/* Makes a PDF of an article in the reader's own browser. StoryPage loads this file, and the PDF
   library, only when somebody presses the button. Sizes are in points on an A4 page. */
import { jsPDF } from 'jspdf'
import regular from '../assets/plus-jakarta-regular.ttf?url'
import bold from '../assets/plus-jakarta-bold.ttf?url'
import { INLINE, parse } from './markdown'

const [WIDTH, HEIGHT, SIDE, TOP, BOTTOM] = [595.28, 841.89, 62, 64, 74]
const TEXT = WIDTH - 2 * SIDE
const CAPTION = 34 // kept free below a picture
const [INK, MUTED, ACCENT] = ['#040819', '#505970', '#2f7f88']

const load = (src) => new Promise((done, fail) => {
  const img = new Image()
  img.crossOrigin = 'anonymous' // pictures on other sites can only be used if that site allows it
  img.onload = () => done(img)
  img.onerror = fail
  img.src = src
})

/** Any picture the browser can show, as a JPEG no larger than the page needs, or as a PNG to keep it see-through. */
async function picture(src, { png = false, width = 1400 } = {}) {
  const img = await load(src)
  const scale = png ? width / img.naturalWidth : Math.min(1, width / img.naturalWidth)
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(img.naturalWidth * scale), height: Math.round(img.naturalHeight * scale) })
  const ctx = canvas.getContext('2d')
  if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height) }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  return { data: canvas.toDataURL(png ? 'image/png' : 'image/jpeg', 0.84), type: png ? 'PNG' : 'JPEG', ratio: canvas.height / canvas.width }
}

const base64 = async (url) => {
  const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}

/** The team's name as it is drawn in the logo (index.html) */
const wordmark = () => {
  const { innerHTML } = document.getElementById('uart-name')
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="315 59 740 142" width="740" height="142" fill="${INK}">${innerHTML}</svg>`)}`
}

/** "Some **bold** text" → words with their look: [{ text, bold, link }] */
function words(text, look = {}) {
  const out = []
  let last = 0
  const plain = (s) => out.push(...s.split(/(\s+)/).filter(Boolean).map((t) => ({ ...look, text: t })))
  for (const m of text.matchAll(INLINE)) {
    plain(text.slice(last, m.index))
    if (m[1]) out.push(...words(m[1], { ...look, bold: true }))
    else if (m[4]) out.push(...words(m[4], { ...look, link: new URL(m[5], location.origin).href }))
    else plain(m[2] ?? m[3] ?? ' ')
    last = m.index + m[0].length
  }
  plain(text.slice(last))
  return out
}

export async function downloadPdf(story, brand) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true })
  const address = location.href.split(/[?#]/)[0]
  const blocks = parse(story.body)
  const cover = blocks[0]?.type === 'image' ? '' : story.image // many articles open with the same picture
  const pictures = [...new Set([cover, ...blocks.filter((b) => b.type === 'image').map((b) => b.src)].filter(Boolean))]
  const [regularFont, boldFont, badge, name, ...shots] = await Promise.all([
    base64(regular), base64(bold),
    picture(brand.emblem, { png: true, width: 300 }).catch(() => null), picture(wordmark(), { png: true, width: 1100 }),
    ...pictures.map((src) => picture(src).catch(() => null)), // the PDF does without a picture that cannot be read
  ])
  const shot = new Map(pictures.map((src, i) => [src, shots[i]]))
  for (const [style, font] of [['normal', regularFont], ['bold', boldFont]]) {
    doc.addFileToVFS(`${style}.ttf`, font)
    doc.addFont(`${style}.ttf`, 'Jakarta', style)
  }

  let y = TOP
  const room = (height) => { if (y + height > HEIGHT - BOTTOM) { doc.addPage(); y = TOP } }
  const pen = (size, isBold, color) => doc.setFont('Jakarta', isBold ? 'bold' : 'normal').setFontSize(size).setTextColor(color)

  /** Writes wrapped text at y and moves y below it. */
  const write = (text, { size = 10.5, leading = 1.65, color = INK, isBold = false, left = SIDE, before = 0, keep = 1 } = {}) => {
    const line = size * leading
    const width = (w) => { pen(size, w.bold || isBold, color); return doc.getTextWidth(w.text) }
    const lines = [[]]
    let x = 0
    for (const w of words(text)) {
      const space = !w.text.trim()
      w.width = width(w)
      if (!space && x + w.width > SIDE + TEXT - left && x) { lines.push([]); x = 0 }
      if (space && !x) continue
      lines.at(-1).push({ ...w, x })
      x += w.width
    }
    y += before
    room(line * Math.min(keep, lines.length))
    for (const [i, row] of lines.entries()) {
      room(i === lines.length - 2 ? 2 * line : line) // no last line alone on a new page
      for (const w of row) {
        pen(size, w.bold || isBold, w.link ? ACCENT : color).text(w.text, left + w.x, y + size)
        if (w.link) doc.link(left + w.x, y, w.width, line, { url: w.link })
      }
      y += line
    }
  }
  const show = (image, { most = 330, before = 0 } = {}) => {
    if (!image) return
    y += before
    let height = Math.min(most, TEXT * image.ratio)
    const left = HEIGHT - BOTTOM - y - CAPTION
    if (left > height * 0.6) height = Math.min(height, left) // a little smaller rather than a gap in the page
    const width = height / image.ratio
    room(height + CAPTION)
    doc.addImage(image.data, image.type, SIDE + (TEXT - width) / 2, y, width, height)
    y += height
  }

  // Logo, title and who wrote it
  if (badge) doc.addImage(badge.data, 'PNG', SIDE, y - 14, 30 / badge.ratio, 30)
  doc.addImage(name.data, 'PNG', SIDE + (badge ? 30 / badge.ratio + 6 : 0), y - 10, 22 / name.ratio, 22)
  doc.link(SIDE, y - 14, 180, 30, { url: location.origin })
  y += 48
  const about = [story.category, story.note].filter(Boolean).join(', ')
  if (about) write(about, { size: 9.5, color: ACCENT, isBold: true })
  write(story.title, { size: 25, leading: 1.22, isBold: true, before: 4 })
  if (story.excerpt) write(story.excerpt, { size: 12, leading: 1.55, color: MUTED, before: 10 })
  const by = story.people.length ? new Intl.ListFormat('en').format(story.people.map((p) => p.name)) : story.author
  if (by) write(`By ${by}`, { size: 10, isBold: true, before: 10 })
  show(shot.get(cover), { before: 18, most: 290 })
  y += 12

  for (const b of blocks) {
    if (b.type === 'heading') {
      y += y > TOP ? (b.level === 2 ? 20 : 12) : 0
      room(80) // never alone at the foot of a page
      write(b.text, { size: b.level === 2 ? 15.5 : 12.5, leading: 1.35, isBold: true })
    } else if (b.type === 'image') {
      show(shot.get(b.src), { before: 14 })
      if (b.caption) write(b.caption, { size: 9, leading: 1.5, color: MUTED, before: 5 })
      y += 6
    } else if (b.type === 'list' || b.type === 'steps') {
      b.items.forEach((item, i) => {
        y += i ? 3 : 7
        room(18)
        pen(10.5, true, ACCENT).text(b.type === 'list' ? '•' : `${i + 1}.`, SIDE + 2, y + 10.5)
        write(item, { left: SIDE + 20 })
      })
    } else if (b.type === 'video') write(`[Watch the video](${b.url})`, { isBold: true, before: 9 })
    else if (b.type === 'quote') write(b.text, { size: 12.5, leading: 1.6, isBold: true, left: SIDE + 14, before: 12 })
    else write(b.text, { before: 8, keep: 2 })
  }

  const pages = doc.getNumberOfPages()
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i).setDrawColor('#dfe3ec').setLineWidth(0.6).line(SIDE, HEIGHT - 48, WIDTH - SIDE, HEIGHT - 48)
    pen(8, false, MUTED).textWithLink(`Read online at ${location.host}`, SIDE, HEIGHT - 33, { url: address })
    doc.text(`${i} / ${pages}`, WIDTH - SIDE, HEIGHT - 33, { align: 'right' })
  }
  doc.setProperties({ title: story.title, author: by || brand.fullName, subject: story.excerpt ?? '' })
  doc.save(`${story.href.split('/').pop()}.pdf`)
}
