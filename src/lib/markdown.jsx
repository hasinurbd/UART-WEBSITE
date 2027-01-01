/* A small Markdown reader for articles: ## headings, paragraphs, - lists, 1. lists, > quotes,
   **bold**, *italic*, `code`, [links](url), ![caption](image), and a video address on its own line.
   It builds React elements, so nothing in the text can inject HTML. */
import Media from '../components/Media'
import VideoPlayer from '../components/VideoPlayer'
import { parseVideo } from './video'

const anchor = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')
const SAFE = /^(https?:|mailto:|tel:|\/|#)/i

export function parse(source = '') {
  const blocks = []
  const seen = new Map()
  for (const raw of source.replace(/\r/g, '').split(/\n{2,}/)) {
    let text = raw.trim()
    // A heading may be followed directly by text, without a blank line
    const heading = /^(#{2,4})\s+(.+)(?:\n([\s\S]*))?$/.exec(text)
    if (heading) {
      const base = anchor(heading[2]) || 'section'
      const n = (seen.get(base) ?? 0) + 1
      seen.set(base, n)
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2], id: n > 1 ? `${base}-${n}` : base })
      text = (heading[3] ?? '').trim()
    }
    if (!text) continue
    const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(text)
    const lines = text.split('\n')
    if (image) blocks.push({ type: 'image', caption: image[1], src: image[2] })
    else if (lines.length === 1 && /^(https?:\/\/|\/)\S+$/.test(text) && ['youtube', 'file'].includes(parseVideo(text)?.kind)) blocks.push({ type: 'video', url: text })
    else if (lines.every((l) => /^[-*]\s+/.test(l))) blocks.push({ type: 'list', items: lines.map((l) => l.replace(/^[-*]\s+/, '')) })
    else if (lines.every((l) => /^\d+[.)]\s+/.test(l))) blocks.push({ type: 'steps', items: lines.map((l) => l.replace(/^\d+[.)]\s+/, '')) })
    else if (lines.every((l) => l.startsWith('>'))) blocks.push({ type: 'quote', text: lines.map((l) => l.replace(/^>\s?/, '')).join(' ') })
    else blocks.push({ type: 'text', text })
  }
  return blocks
}

export const headings = (source) => parse(source).filter((b) => b.type === 'heading' && b.level === 2)

/** Groups: 1 bold, 2 italic, 3 code, 4 and 5 link */
export const INLINE = /\*\*(.+?)\*\*|\*([^*\n]+)\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\n/g

function inline(text) {
  const out = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const key = m.index
    if (m[1]) out.push(<strong key={key}>{inline(m[1])}</strong>)
    else if (m[2]) out.push(<em key={key}>{inline(m[2])}</em>)
    else if (m[3]) out.push(<code key={key} className="rounded-md bg-stone px-1.5 py-0.5 text-[.9em]">{m[3]}</code>)
    else if (m[4]) out.push(SAFE.test(m[5]) ? <a key={key} href={m[5]} {...(/^https?:/.test(m[5]) && { target: '_blank', rel: 'noreferrer' })} className="font-semibold underline decoration-accent underline-offset-4">{m[4]}</a> : m[4])
    else out.push(<br key={key} />)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function Markdown({ children }) {
  return parse(children).map((b, i) => {
    switch (b.type) {
      case 'heading': {
        const H = `h${b.level}`
        return <H key={i} id={b.id} className={`scroll-mt-28 font-semibold tracking-[-.02em] text-balance text-ink ${b.level === 2 ? 'mt-12 text-[clamp(24px,2.3vw,31px)] leading-[1.25] first:mt-0' : 'mt-8 text-[20px] leading-[1.35]'}`}>{b.text}</H>
      }
      case 'image':
        return (
          <figure key={i} className="my-9">
            <div className="overflow-hidden rounded-[20px] bg-stone"><Media src={b.src} alt={b.caption} className="h-auto! max-h-[78vh] object-contain!" /></div>
            {b.caption && <figcaption className="mt-3 text-[14px] leading-[1.5] text-muted">{b.caption}</figcaption>}
          </figure>
        )
      case 'video': return <VideoPlayer key={i} url={b.url} className="my-9" />
      case 'list': return <ul key={i} className="mt-5 list-disc space-y-2 pl-5 marker:text-accent">{b.items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ul>
      case 'steps': return <ol key={i} className="mt-5 list-decimal space-y-2 pl-5 marker:font-semibold marker:text-accent">{b.items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ol>
      case 'quote': return <blockquote key={i} className="my-8 text-[1.15em] leading-[1.6] font-medium text-ink">{inline(b.text)}</blockquote>
      default: return <p key={i} className="mt-5 first:mt-0">{inline(b.text)}</p>
    }
  })
}
