import { useId, useRef, useState } from 'react'
import { Markdown } from '../lib/markdown'
import { parseVideo } from '../lib/video'
import VideoPlayer from '../components/VideoPlayer'
import { Chevron } from '../components/Icons'
import { getIn, slugify, useStore } from './store'
import { DropZone, MediaPicker, Thumb, UploadButton, useUpload } from './media'
import { Button, ConfirmButton, Notice, input } from './ui'

/** Draws the fields of one object. `path` says where the object lives in the content. */
export function Fields({ fields, path }) {
  return (
    <div className="grid gap-x-5 gap-y-6 sm:grid-cols-2">
      {fields.map((f) => <Field key={f.key + f.type} field={f} path={path ? `${path}.${f.key}` : f.key} owner={path} />)}
    </div>
  )
}

const TYPES = { text: Text, number: Number_, long: Long, lines: Lines, date: DateField, select: Select, suggest: Suggest, toggle: Toggle, slug: Slug, readtime: ReadTime, image: Picture, media: Picture, file: Picture, images: Pictures, video: Video, pairs: Pairs, people: People, markdown: MarkdownField, list: List, group: Group, labels: Labels }
const NO_LABEL = new Set(['toggle', 'list', 'group', 'video', 'images', 'pairs', 'people', 'labels'])

function Field({ field, path, owner }) {
  const { content, update } = useStore()
  const id = useId()
  const Control = TYPES[field.type]
  const props = { id, field, path, owner, value: getIn(content, path), onChange: (v) => update(path, v), 'aria-describedby': field.help ? `${id}h` : undefined }
  const Box = NO_LABEL.has(field.type) && field.type !== 'toggle' ? 'fieldset' : 'div'
  return (
    <Box className={`min-w-0 ${field.half ? '' : 'sm:col-span-2'}`}>
      {field.type !== 'toggle' && (NO_LABEL.has(field.type) ? <legend className="text-[14px] font-semibold">{field.label}</legend> : <label htmlFor={id} className="text-[14px] font-semibold">{field.label}</label>)}
      {field.help && field.type !== 'toggle' && <p id={`${id}h`} className="mt-0.5 text-[13px] leading-snug text-muted">{field.help}</p>}
      <div className={field.type === 'toggle' ? '' : 'mt-1.5'}><Control {...props} /></div>
    </Box>
  )
}

/* -------------------------------------------------------------- simple fields */

const pass = ({ id, 'aria-describedby': d }) => ({ id, 'aria-describedby': d })
function Text({ value, onChange, ...p }) { return <input {...pass(p)} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={input} /> }
function Number_({ value, onChange, ...p }) { return <input {...pass(p)} type="number" min="0" value={value} onChange={(e) => onChange(Math.max(0, Math.round(+e.target.value || 0)))} className={input} /> }
function Long({ value, onChange, ...p }) { return <textarea {...pass(p)} value={value} onChange={(e) => onChange(e.target.value)} rows={3} className={`${input} field-sizing-content max-h-[420px] min-h-[92px] leading-[1.55]`} /> }

/** A list of short texts, typed one per line. Empty lines are dropped when leaving the field. */
function Lines({ value, onChange, ...p }) {
  const [draft, setDraft] = useState(null)
  return <textarea {...pass(p)} rows={3} value={draft ?? value.join('\n')} onChange={(e) => { setDraft(e.target.value); onChange(e.target.value.split('\n').map((l) => l.trim()).filter(Boolean)) }} onBlur={() => setDraft(null)} className={`${input} field-sizing-content max-h-[420px] min-h-[92px] leading-[1.6]`} />
}

/** Stored the way it is printed ("20 July 2026"), picked from a calendar. */
function DateField({ value, onChange, ...p }) {
  const d = new Date(value)
  const iso = Number.isNaN(+d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return <input {...pass(p)} type="date" value={iso} onChange={(e) => e.target.value && onChange(new Date(`${e.target.value}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }))} className={input} />
}

function Select({ value, onChange, field, ...p }) {
  const options = field.options.includes(value) || !value ? field.options : [value, ...field.options]
  return <select {...pass(p)} value={value} onChange={(e) => onChange(e.target.value)} className={input}>{options.map((o) => <option key={o}>{o}</option>)}</select>
}

/** Free text that offers what other entries already use. */
function Suggest({ value, onChange, field, ...p }) {
  const { content } = useStore()
  const known = [...new Set(getIn(content, field.from).map((x) => x[field.key]).filter(Boolean))]
  return <><input {...pass(p)} list={`${p.id}l`} value={value} onChange={(e) => onChange(e.target.value)} className={input} /><datalist id={`${p.id}l`}>{known.map((k) => <option key={k} value={k} />)}</datalist></>
}

function Toggle({ id, value, onChange, field }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center justify-between gap-5 rounded-[14px] bg-stone px-4 py-3.5">
      <span><span className="block text-[14px] font-semibold">{field.label}</span>{field.help && <span className="mt-0.5 block text-[13px] leading-snug text-muted">{field.help}</span>}</span>
      <input id={id} type="checkbox" role="switch" className="peer sr-only" checked={value} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className="relative h-6 w-11 shrink-0 rounded-full bg-ink/25 transition peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 after:absolute after:top-[3px] after:left-[3px] after:h-[18px] after:w-[18px] after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  )
}

/** The last part of the page's address. New entries follow their title until it is edited here. */
function Slug({ value, onChange, field, owner, ...p }) {
  const { content, saved } = useStore()
  const title = getIn(content, `${owner}.${field.from}`)
  const list = owner.split('.').slice(0, -1).join('.')
  const live = value && getIn(saved, list)?.some((x) => x.slug === value)
  return (
    <>
      <span className={`${input} flex! items-center gap-0 focus-within:border-accent`}>
        <span className="shrink-0 text-muted">{field.base}</span>
        <input {...pass(p)} value={value} placeholder={slugify(title) || 'from-the-title'} onChange={(e) => onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-'))} onBlur={() => onChange(slugify(value))} className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted" />
      </span>
      {live && <p className="mt-1 text-[13px] text-muted">Changing this breaks links people have already shared.</p>}
    </>
  )
}

function ReadTime({ value, onChange, field, owner, ...p }) {
  const { content } = useStore()
  const words = (getIn(content, `${owner}.${field.from}`) ?? '').split(/\s+/).length
  const guess = `${Math.max(1, Math.round(words / 200))} min read`
  return <span className="flex items-center gap-2"><input {...pass(p)} value={value} onChange={(e) => onChange(e.target.value)} className={input} />{value !== guess && <Button onClick={() => onChange(guess)}>Use {guess.replace(' read', '')}</Button>}</span>
}

/* -------------------------------------------------------------------- media */

const KIND = { image: 'image', media: 'media', file: 'file' }
function Picture({ value, onChange, field, compact = false, kind = KIND[field?.type] ?? 'image', ...p }) {
  const [picking, setPicking] = useState(false)
  const { upload, busy, error } = useUpload(kind)
  const add = async (files) => { const [one] = await upload(files.slice(0, 1)); if (one) onChange(one.url) }
  return (
    <DropZone onFiles={add} className="rounded-[16px]">
      <div className={`flex gap-4 ${compact ? 'items-center' : 'flex-col sm:flex-row'}`}>
        {field?.type !== 'file' && <Thumb src={value} className={compact ? 'h-16 w-16 shrink-0 rounded-[12px]' : 'aspect-[4/3] w-full shrink-0 rounded-[16px] sm:w-[200px]'} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2">
            <UploadButton kind={kind} small look="line" busy={busy} label={value ? 'Upload another' : 'Upload'} onFiles={add} />
            <Button small look="line" onClick={() => setPicking(true)}>Choose from library</Button>
            {value && <Button small look="line" onClick={() => onChange('')}>Remove</Button>}
          </div>
          <input {...pass(p)} aria-label={p.id ? undefined : 'Address'} value={value} placeholder="or paste an address, https://…" onChange={(e) => onChange(e.target.value.trim())} className={`${input} mt-2.5 text-[13px]!`} />
          {error && <div className="mt-2"><Notice>{error}</Notice></div>}
        </div>
      </div>
      <MediaPicker open={picking} kind={kind} onClose={() => setPicking(false)} onPick={(u) => { onChange(u); setPicking(false) }} />
    </DropZone>
  )
}

/** Several pictures in order. */
function Pictures({ value, onChange, field }) {
  const items = [value].flat().filter(Boolean)
  const [picking, setPicking] = useState(false)
  const kind = field.video ? 'media' : 'image'
  const { upload, busy, error } = useUpload(kind)
  const add = async (files) => { const done = await upload(files); if (done.length) onChange([...items, ...done.map((d) => d.url)]) }
  const move = (i, by) => { const next = [...items]; next.splice(i + by, 0, ...next.splice(i, 1)); onChange(next) }
  return (
    <DropZone onFiles={add} className="rounded-[16px] bg-stone p-3">
      {items.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {items.map((src, i) => (
            <li key={src + i}>
              <Thumb src={src} className="aspect-[4/3] w-full rounded-[12px]" />
              <div className="mt-1.5 flex gap-1">
                <Arrow label={`Move picture ${i + 1} earlier`} turn="rotate-90" disabled={!i} onClick={() => move(i, -1)} />
                <Arrow label={`Move picture ${i + 1} later`} turn="-rotate-90" disabled={i === items.length - 1} onClick={() => move(i, 1)} />
                <button type="button" onClick={() => onChange(items.filter((_, k) => k !== i))} aria-label={`Remove picture ${i + 1}`} className="ml-auto rounded-full px-2.5 text-[13px] font-semibold hover:bg-mist">Remove</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2"><UploadButton kind={kind} multiple small busy={busy} onFiles={add} /><Button small look="line" onClick={() => setPicking(true)}>Choose from library</Button><span className="text-[13px] text-muted">or drop files here</span></div>
      {error && <div className="mt-3"><Notice>{error}</Notice></div>}
      <MediaPicker open={picking} kind={kind} onClose={() => setPicking(false)} onPick={(u) => { onChange([...items, u]); setPicking(false) }} />
    </DropZone>
  )
}

const Arrow = ({ label, turn, ...rest }) => <button type="button" aria-label={label} title={label} className="grid h-8 w-8 shrink-0 place-items-center rounded-full transition hover:bg-mist disabled:opacity-30" {...rest}><Chevron className={`h-3.5 w-3.5 ${turn}`} /></button>

function Video({ value, onChange }) {
  const { upload, busy, error } = useUpload()
  const id = useId()
  const set = (k) => (v) => onChange({ ...value, [k]: v })
  const found = parseVideo(value.url)
  const add = async (files) => { const [one] = await upload(files.slice(0, 1)); if (one) set('url')(one.url) }
  return (
    <div className="grid gap-5 rounded-[16px] bg-stone p-4 md:grid-cols-[1.2fr_1fr]">
      <div className="space-y-4">
        <div>
          <label htmlFor={`${id}u`} className="text-[13px] font-semibold">YouTube link or video address</label>
          <div className="mt-1.5 flex gap-2"><input id={`${id}u`} value={value.url} placeholder="https://www.youtube.com/watch?v=…" onChange={(e) => set('url')(e.target.value.trim())} className={input} /><UploadButton kind="video" look="line" label="Upload MP4" busy={busy} onFiles={add} /></div>
          <p className="mt-1.5 text-[13px] text-muted">{!value.url ? 'No video yet' : { youtube: 'YouTube video recognized', file: 'Plays on the page', link: 'Not a YouTube or MP4 address: it will open in a new tab' }[found.kind]}</p>
          {error && <Notice>{error}</Notice>}
        </div>
        <div><label htmlFor={`${id}t`} className="text-[13px] font-semibold">Title</label><input id={`${id}t`} value={value.title} onChange={(e) => set('title')(e.target.value)} className={`${input} mt-1.5`} /></div>
        <div><p className="mb-1.5 text-[13px] font-semibold">Picture before it plays</p><Picture value={value.poster} onChange={set('poster')} compact /></div>
      </div>
      <div><VideoPlayer {...value} className="rounded-[16px]!" /></div>
    </div>
  )
}

/* -------------------------------------------------------------------- lists */

/** Label and value rows, such as technical specs. */
function Pairs({ value, onChange }) {
  // Rows live here while typing: two half-typed labels may be equal for a moment
  const [rows, setRows] = useState(() => Object.entries(value))
  const [seen, setSeen] = useState(value)
  if (value !== seen) { setSeen(value); setRows(Object.entries(value)) }
  const commit = (next) => {
    const made = Object.fromEntries(next.filter(([k]) => k.trim()))
    setRows(next)
    setSeen(made)
    onChange(made)
  }
  const set = (i, k, v) => commit(rows.map((r, n) => (n === i ? (k ? [r[0], v] : [v, r[1]]) : r)))
  const move = (i, by) => { const next = [...rows]; next.splice(i + by, 0, ...next.splice(i, 1)); commit(next) }
  const twice = rows.find(([k], i) => k && rows.findIndex(([o]) => o === k) !== i)
  return (
    <div className="space-y-2">
      {rows.map(([k, v], i) => (
        <div key={i} className="flex items-center gap-2">
          <input aria-label={`Label ${i + 1}`} placeholder="Weight" value={k} onChange={(e) => set(i, 0, e.target.value)} className={input} />
          <input aria-label={`Value ${i + 1}`} placeholder="7 kg" value={v} onChange={(e) => set(i, 1, e.target.value)} className={input} />
          <Arrow label="Move up" turn="rotate-180" disabled={!i} onClick={() => move(i, -1)} />
          <Button small onClick={() => commit(rows.filter((_, n) => n !== i))} aria-label={`Remove ${k || `row ${i + 1}`}`}>Remove</Button>
        </div>
      ))}
      {twice && <Notice>“{twice[0]}” is there twice. Only the last one will be kept.</Notice>}
      <Button small onClick={() => setRows([...rows, ['', '']])}>Add a row</Button>
    </div>
  )
}

function People({ value, onChange }) {
  const { content } = useStore()
  const names = content.team_section.members.map((m) => m.name)
  const rest = names.filter((n) => !value.includes(n))
  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((n) => <span key={n} className="inline-flex h-10 items-center gap-2 rounded-full bg-stone pr-1.5 pl-4 text-[14px] font-semibold">{n}<button type="button" onClick={() => onChange(value.filter((x) => x !== n))} aria-label={`Remove ${n}`} className="grid h-7 w-7 place-items-center rounded-full text-[17px] hover:bg-mist">×</button></span>)}
      <select aria-label="Add an author" value="" onChange={(e) => onChange([...value, e.target.value])} className={`${input} w-auto!`}><option value="" disabled>Add an author</option>{rest.map((n) => <option key={n}>{n}</option>)}</select>
    </div>
  )
}

function List({ value, onChange, field, path }) {
  const [open, setOpen] = useState(null)
  const move = (i, by) => { const next = [...value]; next.splice(i + by, 0, ...next.splice(i, 1)); onChange(next); setOpen(null) }
  return (
    <div className="space-y-2">
      {value.map((x, i) => (
        <div key={i} className="rounded-[16px] border border-line">
          <div className="flex items-center gap-1 py-1.5 pr-2 pl-1.5">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-w-0 flex-1 items-center gap-3 rounded-[11px] px-2.5 py-2 text-left text-[15px] font-semibold hover:bg-stone">
              <Chevron className={`h-3.5 w-3.5 shrink-0 transition-transform ${open === i ? 'rotate-180' : ''}`} />
              <span className="truncate">{x[field.title] || `New ${field.noun}`}</span>
            </button>
            <Arrow label="Move up" turn="rotate-180" disabled={!i} onClick={() => move(i, -1)} />
            <Arrow label="Move down" turn="" disabled={i === value.length - 1} onClick={() => move(i, 1)} />
            <ConfirmButton label="Delete" onConfirm={() => { onChange(value.filter((_, k) => k !== i)); setOpen(null) }} />
          </div>
          {open === i && <div className="border-t border-line p-4 md:p-5"><Fields fields={field.fields} path={`${path}.${i}`} /></div>}
        </div>
      ))}
      <Button small onClick={() => { onChange([...value, field.blank()]); setOpen(value.length) }}>Add a {field.noun}</Button>
    </div>
  )
}

function Group({ field, path }) { return <div className="rounded-[16px] bg-stone p-4"><Fields fields={field.fields} path={path} /></div> }

function Labels({ value, onChange }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {value.map((l, i) => <label key={l.href} className="flex items-center gap-3 text-[13px] text-muted"><span className="w-24 shrink-0">{l.href}</span><input value={l.label} onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)))} className={input} /></label>)}
    </div>
  )
}

/* ----------------------------------------------------------------- articles */

function MarkdownField({ value, onChange, ...p }) {
  const [preview, setPreview] = useState(false)
  const [picking, setPicking] = useState(false)
  const area = useRef(null)
  const { upload, busy, error } = useUpload('image')

  /** Puts text around, or in place of, the selection. */
  const insert = (before, after = '', block = false) => {
    const { selectionStart: a, selectionEnd: b } = area.current
    const gap = block && a > 0 && !value.slice(0, a).endsWith('\n\n') ? '\n\n' : ''
    const middle = value.slice(a, b)
    onChange(value.slice(0, a) + gap + before + middle + after + value.slice(b))
    const at = a + gap.length + before.length
    requestAnimationFrame(() => { area.current?.focus(); area.current?.setSelectionRange(at, at + middle.length) })
  }
  const picture = (url) => insert('![', `](${url})\n\n`, true)
  const add = async (files) => { const done = await upload(files); for (const d of done.slice(0, 1)) picture(d.url) }
  const tools = [['Heading', () => insert('## ', '', true)], ['Bold', () => insert('**', '**')], ['Italic', () => insert('*', '*')], ['Link', () => insert('[', '](https://)')], ['List', () => insert('- ', '', true)], ['Quote', () => insert('> ', '', true)]]
  return (
    <div className="overflow-hidden rounded-[16px] border border-line">
      <div className="flex flex-wrap items-center gap-1 border-b border-line bg-stone p-1.5">
        {!preview && tools.map(([label, run]) => <button key={label} type="button" onClick={run} className="h-8 rounded-full px-3 text-[13px] font-semibold hover:bg-mist">{label}</button>)}
        {!preview && <button type="button" onClick={() => setPicking(true)} className="h-8 rounded-full px-3 text-[13px] font-semibold hover:bg-mist">Picture</button>}
        <button type="button" aria-pressed={preview} onClick={() => setPreview(!preview)} className="ml-auto h-8 rounded-full bg-panel px-4 text-[13px] font-semibold">{preview ? 'Write' : 'Preview'}</button>
      </div>
      {preview
        ? <div className="max-h-[70vh] min-h-[420px] overflow-y-auto bg-page p-6 text-[17px] leading-[1.75] md:px-10"><div className="mx-auto max-w-[720px]"><Markdown>{value}</Markdown></div></div>
        : <DropZone onFiles={add}><textarea ref={area} {...pass(p)} value={value} onChange={(e) => onChange(e.target.value)} className="block max-h-[70vh] min-h-[420px] w-full resize-y bg-panel p-5 text-[15px] leading-[1.7] outline-none" /></DropZone>}
      {(busy > 0 || error) && <div className="border-t border-line p-3">{error ? <Notice>{error}</Notice> : <Notice tone="info">Uploading the picture</Notice>}</div>}
      <MediaPicker open={picking} kind="image" onClose={() => setPicking(false)} onPick={(u) => { setPicking(false); setTimeout(() => picture(u), 50) }} />
    </div>
  )
}
