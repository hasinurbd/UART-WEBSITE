import { lazy, Suspense } from 'react'
import { siteContent } from '../data/siteContent'
import { SmartLink } from '../lib/ui'
import Dialog from './Dialog'
import Media from './Media'
import { ArrowRight, ArrowUp, Close } from './Icons'

const QRCode = lazy(() => import('qrcode.react').then((x) => ({ default: x.QRCodeSVG }))) // only this window needs it

export default function SponsorModal({ open, onClose }) {
  const c = siteContent.sponsorModal
  const { address, email, phone, phoneHref, link } = siteContent.contact
  const row = 'text-[16px] leading-snug font-semibold underline-offset-4 hover:underline'
  return (
    <Dialog open={open} onClose={onClose} labelledBy="sponsor-title" className="w-full max-w-[720px] overflow-hidden rounded-[28px] text-white shadow-2xl">
      <div className="absolute inset-0 -z-10 bg-[#040819]">
        <Media {...c.background} eager />
        <div className="absolute inset-0 bg-gradient-to-r from-[#040819]/85 via-[#040819]/70 to-[#040819]/80" />
      </div>
      <button type="button" onClick={onClose} aria-label={c.closeLabel} className="absolute top-5 right-5 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/25 backdrop-blur transition hover:rotate-90 hover:bg-white/40">
        <Close className="h-4 w-4" />
      </button>
      <div className="grid gap-7 p-7 sm:grid-cols-[206px_1fr] sm:gap-10 sm:p-10">
        <div className="hidden self-start rounded-[18px] bg-white p-6 sm:block">
          <div className="aspect-square"><Suspense fallback={null}><QRCode value={c.qrValue} level="M" className="h-auto w-full" fgColor="#0a0a0a" title={`Email ${email}`} /></Suspense></div>
        </div>
        <div>
          <p className="pr-10 text-[11px] font-semibold tracking-[.12em] uppercase opacity-85">{c.eyebrow}</p>
          <h2 id="sponsor-title" className="display mt-2.5 text-[clamp(36px,6vw,46px)]">{c.title}</h2>
          <ul className="mt-5 space-y-3">
            <li><a href={`mailto:${email}`} className={`${row} break-all`}>{email}</a></li>
            <li><a href={phoneHref} className={row}>{phone}</a></li>
          </ul>
          <p className="mt-5 max-w-[34ch] text-[15px] leading-[1.6] font-medium">{address}</p>
          <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px] font-bold">
            <SmartLink page href="/sponsor" onClick={onClose} className="inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-[#040819]">Packages and benefits <ArrowRight /></SmartLink>
            <SmartLink href={link.href} className="inline-flex items-center gap-1.5">{link.label} <ArrowUp /></SmartLink>
          </p>
        </div>
      </div>
    </Dialog>
  )
}
