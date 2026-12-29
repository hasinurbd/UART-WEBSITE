import { useEffect, useRef, useState } from 'react'
import { parseVideo } from '../lib/video'
import Media from './Media'
import { ArrowUp, Play } from './Icons'

/** A poster that turns into the player when pressed, so YouTube loads nothing until then.
    Without a `url` it holds the place and says the video is on its way. */
export default function VideoPlayer({ url, title = '', poster, tint = ['#35598f', '#12264c'], className = '' }) {
  const video = parseVideo(url)
  // Remembering the url, not true/false: a new video starts from its poster again
  const [playing, setPlaying] = useState(null)
  const frame = useRef(null)
  const on = !!url && playing === url
  useEffect(() => { if (on) frame.current?.focus() }, [on])

  const image = poster || (video?.kind === 'youtube' ? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg` : '')
  const cover = (
    <>
      <span className="absolute inset-0 transition-transform duration-[1.2s] ease-air group-hover:scale-[1.03]">
        {image || video?.kind !== 'file' ? <Media src={image} tint={tint} mark={false} /> : <video src={`${url}#t=0.5`} preload="metadata" muted playsInline aria-hidden="true" className="h-full w-full object-cover" />}
      </span>
      <span className="absolute inset-0 bg-gradient-to-b from-black/15 via-black/10 to-black/65" />
    </>
  )
  const box = `relative block aspect-video w-full overflow-hidden rounded-[26px] bg-[#040819] text-left text-white ${className}`
  const line = 'absolute inset-x-6 bottom-5 flex items-end justify-between gap-4 text-[clamp(16px,1.6vw,22px)] leading-snug font-semibold md:inset-x-8 md:bottom-7'

  if (!video) {
    return (
      <div className={box} data-video="empty">
        {cover}
        <span className="absolute inset-0 grid place-items-center"><PlayMark muted /></span>
        <span className={line}>{title || 'Video'}<span className="shrink-0 text-[14px] font-medium opacity-85">Coming soon</span></span>
      </div>
    )
  }
  if (video.kind === 'link') {
    return <a href={url} target="_blank" rel="noreferrer" className={`group ${box}`}>{cover}<span className="absolute inset-0 grid place-items-center"><PlayMark /></span><span className={line}>{title || 'Watch the video'}<ArrowUp /></span></a>
  }
  if (on) {
    return (
      <div className={box}>
        {video.kind === 'youtube' ? (
          <iframe
            ref={frame}
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
            title={title || 'YouTube video'}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full border-0"
          />
        ) : (
          <video ref={frame} src={url} poster={image || undefined} controls autoPlay playsInline tabIndex={0} aria-label={title || 'Video'} className="h-full w-full" />
        )}
      </div>
    )
  }
  return (
    <button type="button" onClick={() => setPlaying(url)} aria-label={`Play video: ${title || 'untitled'}`} className={`group ${box}`}>
      {cover}
      <span className="absolute inset-0 grid place-items-center"><PlayMark /></span>
      {title && <span className={line}>{title}</span>}
    </button>
  )
}

const PlayMark = ({ muted = false }) => (
  <span className={`grid h-[clamp(60px,7vw,92px)] w-[clamp(60px,7vw,92px)] place-items-center rounded-full transition-transform duration-500 ease-air group-hover:scale-110 ${muted ? 'bg-white/20 text-white/80 backdrop-blur-sm' : 'bg-white text-[#040819] shadow-2xl'}`}>
    <Play className="ml-[6%] h-[38%] w-[38%]" />
  </span>
)
