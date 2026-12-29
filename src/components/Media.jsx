import { DroneMark } from './Brand'

const VIDEO = /\.(mp4|webm|mov|m4v)(\?.*)?$/i

/** One slot: an image, a muted looping video, or a placeholder while `src` is empty.
    Placeholder look: `tint` = dark gradient pair, `tone` = light flat color, `mark` = show the emblem. */
export default function Media({ src, alt = '', focus = '50% 50%', tint, tone, mark = true, className = '', eager = false, poster, style, ...rest }) {
  if (!src) {
    return (
      <span
        data-placeholder
        aria-hidden="true"
        className={`grid h-full w-full place-items-center ${tint ? 'text-white/25' : 'placeholder-tone text-ink/15'} ${className}`}
        style={tint ? { background: `linear-gradient(165deg, ${tint[0]}, ${tint[1]})` } : { '--tone': tone ?? '#e2e8f0' }}
      >
        {mark && <DroneMark className="h-auto w-[clamp(28px,22%,120px)]" weight={6} />}
      </span>
    )
  }
  const props = { className: `h-full w-full object-cover ${className}`, style: { objectPosition: focus, ...style }, ...rest }
  if (VIDEO.test(src)) {
    return <video src={src} poster={poster} autoPlay muted loop playsInline preload={eager ? 'auto' : 'metadata'} aria-label={alt || undefined} aria-hidden={!alt || undefined} {...props} />
  }
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" draggable={false} {...props} />
}
