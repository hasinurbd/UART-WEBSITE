import { SmartLink, useUI } from '../lib/ui'
import { siteContent } from '../data/siteContent'
import { Emblem } from '../components/Brand'
import { Search } from '../components/Icons'
import Page from './Page'

export default function NotFound() {
  const { open } = useUI()
  return (
    <Page title="Page not found" className="grid place-items-center pt-32 pb-20">
      <div className="shell text-center">
        <p className="display flex items-center justify-center gap-[.04em] text-[clamp(120px,27vw,360px)] leading-none!" role="img" aria-label="404">
          <span aria-hidden="true">4</span>
          <Emblem className="h-[.74em] animate-[drift_5s_ease-in-out_infinite_alternate]" weight={9} />
          <span aria-hidden="true">4</span>
        </p>
        <h1 className="display mt-6 text-[clamp(36px,4.4vw,72px)]">Page not found</h1>
        <p className="mx-auto mt-4 max-w-[32em] text-[17px] leading-[1.6] text-muted">This page has moved, or the address has a typing mistake in it.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3 text-[15px] font-semibold">
          <SmartLink href="/" className="inline-flex h-12 items-center rounded-full bg-ink px-6 text-on-ink transition-transform duration-300 ease-air hover:scale-[1.02]">Go to the home page</SmartLink>
          <button type="button" aria-haspopup="dialog" onClick={() => open('search')} className="inline-flex h-12 items-center gap-2 rounded-full border border-line px-6 transition-transform duration-300 ease-air hover:scale-[1.02]"><Search className="h-4 w-4" /> Search</button>
        </div>
        <ul className="mt-10 flex flex-wrap justify-center gap-x-6 text-[15px] text-muted">
          {siteContent.nav.items.map((l) => <li key={l.href}><SmartLink page href={l.href} className="inline-block py-2 underline-offset-4 hover:text-ink hover:underline">{l.label}</SmartLink></li>)}
        </ul>
      </div>
    </Page>
  )
}
