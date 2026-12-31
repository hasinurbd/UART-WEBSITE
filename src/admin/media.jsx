import { useMemo, useRef, useState } from 'react'
import Dialog from '../components/Dialog'
import Media from '../components/Media'
import { Close } from '../components/Icons'
import { useStore } from './store'
import { Button, ConfirmButton, Notice, bytes, input, useLoad } from './ui'

const PICTURE = /\.(webp|png|jpe?g|gif|svg)$/i
const VIDEO = /\.(mp4|webm)$/i
const PICTURES = 'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,.heic,.heif'
const VIDEOS = 'video/mp4,video/webm'
const ACCEPT = { image: PICTURES, media: `${PICTURES},${VIDEOS}`, video: VIDEOS, file: 'application/pdf', all: `${PICTURES},${VIDEOS},application/pdf` }

const MAX_MB = 4

/** Opens a picture. Most browsers cannot read iPhone photos (HEIC), so a converter is loaded for those only. */
async function open(file) {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null)
  if (picture || !/^ftyp(hei[cxms]|hev[cxms]|mif1|msf1)/.test(await file.slice(4, 12).text())) return picture
  try {
    const { heicTo } = await import('heic-to')
    return await heicTo({ blob: file, type: 'bitmap' })
  } catch { throw new Error('this iPhone photo could not be converted. Save it as a JPG, then upload that.') }
}

/** Shrinks photos in the browser, so they upload fast. This also drops the place where a photo was taken. */
async function shrink(file, side = 2000) {
  const picture = await open(file)
  if (!picture) return { file } // a video or document
  const scale = Math.min(1, side / Math.max(picture.width, picture.height))
  const size = { width: Math.round(picture.width * scale), height: Math.round(picture.height * scale) }
  if (file.type === 'image/gif') return { file, width: picture.width, height: picture.height } // may be animated
  const canvas = Object.assign(document.createElement('canvas'), size)
  const pen = canvas.getContext('2d')
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(picture, 0, 0, size.width, size.height)
  const write = (type, quality) => new Promise((done) => canvas.toBlob((b) => done(b?.type === type ? b : null), type, quality))
  // Photos full of fine detail, such as grass, stay heavy unless saved a little lighter
  const save = async (type) => { const best = await write(type, 0.88); return best?.size > 700_000 ? write(type, 0.7) : best }
  // Safari cannot write WebP
  const small = (await save('image/webp')) ?? (await save(file.type === 'image/png' ? 'image/png' : 'image/jpeg'))
  const keep = !small || (file.type !== 'image/jpeg' && scale === 1 && file.size <= small.size)
  return keep ? { file, ...size } : { file: small, ...size }
}

export function useUpload(kind) {
  const { call } = useStore()
  const [busy, setBusy] = useState(0)
  const [error, setError] = useState('')
  const upload = async (files) => {
    const done = []
    setError('')
    setBusy(files.length)
    for (const file of files) {
      try {
        const { file: ready, width, height } = await shrink(file)
        if (kind === 'image' && !width) throw new Error('this is not a picture. Use a JPG, PNG, WebP, GIF or HEIC file.')
        if (ready.size > MAX_MB * 1024 * 1024) throw new Error(`larger than ${MAX_MB} MB. Put long videos on YouTube and paste the link.`)
        const form = new FormData()
        form.append('file', ready, file.name)
        if (width) { form.append('width', width); form.append('height', height) }
        done.push(await call('/media', { method: 'POST', form }))
      } catch (e) { setError(`${file.name}: ${e.message}`) }
      setBusy((n) => n - 1)
    }
    setBusy(0)
    return done
  }
  return { upload, busy, error }
}

export function UploadButton({ kind = 'image', multiple = false, label = 'Upload', look = 'main', small = false, busy, onFiles }) {
  const field = useRef(null)
  return (
    <>
      <Button look={look} small={small} disabled={!!busy} onClick={() => field.current.click()}>{busy ? 'Uploading' : label}</Button>
      <input ref={field} type="file" hidden multiple={multiple} accept={ACCEPT[kind]} onChange={(e) => { const files = [...e.target.files]; e.target.value = ''; if (files.length) onFiles(files) }} />
    </>
  )
}

/** Drop files onto its children. */
export function DropZone({ onFiles, className = '', children }) {
  const [over, setOver] = useState(false)
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setOver(true) }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); const files = [...e.dataTransfer.files]; if (files.length) onFiles(files) }}
      className={`${className} ${over ? 'outline-2 outline-offset-4 outline-accent' : ''}`}
    >
      {children}
    </div>
  )
}

export function Thumb({ src, className = '' }) {
  if (src && !PICTURE.test(src) && !VIDEO.test(src) && !/^https?:/.test(src)) return <span className={`grid place-items-center bg-stone text-[13px] font-semibold text-muted uppercase ${className}`}>{src.split('.').pop()}</span>
  if (VIDEO.test(src ?? '')) return <span className={`relative block overflow-hidden bg-black ${className}`}><video src={`${src}#t=0.5`} preload="metadata" muted className="h-full w-full object-cover" /><span className="absolute right-1.5 bottom-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-semibold text-white">Video</span></span>
  return <span className={`checker block overflow-hidden ${className}`}><Media src={src} className={src ? 'object-contain!' : ''} /></span>
}

/** Every picture the website already uses, whether uploaded or built in. */
function usedOn(content) {
  const found = new Set()
  JSON.stringify(content, (_, v) => {
    if (typeof v === 'string') for (const m of v.matchAll(/\/(?:media|uploads)\/[\w./%-]+\.\w+/g)) found.add(m[0])
    return v
  })
  return [...found]
}

export function MediaPicker({ open, kind, onPick, onClose }) {
  return (
    <Dialog open={open} onClose={onClose} labelledBy="picker-title" className="flex max-h-[88dvh] w-full max-w-[920px] flex-col overflow-hidden rounded-[26px] bg-panel shadow-2xl">
      <Picker {...{ kind, onPick, onClose }} />
    </Dialog>
  )
}

function Picker({ kind, onPick, onClose }) {
  const { call, content } = useStore()
  const [data, problem] = useLoad(() => call('/media'))
  const { upload, busy, error } = useUpload(kind)
  const [search, setSearch] = useState('')
  const urls = useMemo(() => {
    const fits = (u) => (kind === 'image' ? PICTURE.test(u) : kind === 'video' ? VIDEO.test(u) : kind === 'file' ? /\.pdf$/i.test(u) : PICTURE.test(u) || VIDEO.test(u))
    return [...new Set([...(data?.media ?? []).map((m) => m.url), ...usedOn(content)])].filter(fits).filter((u) => u.toLowerCase().includes(search.toLowerCase()))
  }, [data, content, kind, search])
  const add = async (files) => { const [first] = await upload(files.slice(0, 1)); if (first) onPick(first.url) }
  return (
    <>
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-5">
        <h2 id="picker-title" className="mr-auto text-[20px] font-semibold tracking-[-.02em]">Choose {kind === 'file' ? 'a document' : kind === 'video' ? 'a video' : 'a picture'}</h2>
        <UploadButton kind={kind} label="Upload new" busy={busy} onFiles={add} />
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-stone"><Close /></button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        {(error || problem) && <div className="mb-4"><Notice>{error || problem}</Notice></div>}
        <input type="search" aria-label="Search files" placeholder="Search by file name" value={search} onChange={(e) => setSearch(e.target.value)} className={input} />
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {urls.map((u) => (
            <li key={u}><button type="button" onClick={() => onPick(u)} className="group block w-full text-left"><Thumb src={u} className="aspect-square w-full rounded-[14px] transition group-hover:opacity-80" /><span className="mt-1.5 block truncate text-[12px] text-muted">{u.split('/').pop()}</span></button></li>
          ))}
        </ul>
        {!urls.length && <p className="py-10 text-center text-[15px] text-muted">{search ? `No file name contains “${search}”.` : 'Nothing here yet. Upload the first one.'}</p>}
      </div>
    </>
  )
}

/** The library screen. */
export function MediaScreen() {
  const { call } = useStore()
  const [data, problem, setData] = useLoad(() => call('/media'))
  const { upload, busy, error } = useUpload()
  const [failed, setFailed] = useState('')
  const [copied, setCopied] = useState('')
  const add = async (files) => { const done = await upload(files); setData({ ...data, media: [...done.reverse(), ...(data?.media ?? [])] }) }
  const remove = async (url) => {
    setFailed('')
    try {
      await call('/media', { method: 'DELETE', body: { url } })
      setData({ ...data, media: data.media.filter((m) => m.url !== url) })
    } catch (e) { setFailed(e.message) }
  }
  const copy = async (url) => { try { await navigator.clipboard.writeText(url); setCopied(url) } catch { /* not allowed */ } }
  if (!data) return problem ? <Notice>{problem}</Notice> : null
  return (
    <DropZone onFiles={add} className="space-y-5 rounded-[22px]">
      <div className="flex flex-wrap items-center gap-4 rounded-[22px] bg-stone p-5 md:p-6">
        <p className="mr-auto max-w-[46em] text-[15px] leading-[1.55]">Drop pictures, short videos or PDFs here. Photos, also from an iPhone (HEIC), become small WebP pictures automatically. Videos and PDFs can be up to {MAX_MB} MB. Longer videos belong on YouTube.</p>
        <UploadButton kind="all" multiple label="Upload files" busy={busy} onFiles={add} />
      </div>
      {(error || failed) && <Notice>{error || failed}</Notice>}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {data.media.map((m) => (
          <li key={m.url}>
            <a href={m.url} target="_blank" rel="noreferrer"><Thumb src={m.url} className="aspect-square w-full rounded-[16px]" /></a>
            <p className="mt-2 truncate text-[14px] font-semibold" title={m.name}>{m.name}</p>
            <p className="text-[13px] text-muted">{[m.width && `${m.width} × ${m.height}`, bytes(m.bytes)].filter(Boolean).join(', ')}</p>
            <div className="mt-2 flex flex-wrap gap-1.5"><Button small onClick={() => copy(m.url)}>{copied === m.url ? 'Copied' : 'Copy address'}</Button><ConfirmButton label="Delete" onConfirm={() => remove(m.url)} /></div>
          </li>
        ))}
      </ul>
      {!data.media.length && <p className="py-12 text-center text-[15px] text-muted">Nothing uploaded yet. The pictures that came with the website can be chosen in every picture field.</p>}
    </DropZone>
  )
}
