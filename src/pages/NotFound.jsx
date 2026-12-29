import { SmartLink } from '../lib/ui'
import { DroneMark } from '../components/Brand'
import Page from './Page'

export default function NotFound() {
  return (
    <Page title="Page not found">
      <div className="shell grid justify-items-center pb-40 text-center">
        <DroneMark className="h-24 w-24 animate-[drift_5s_ease-in-out_infinite_alternate] text-accent" weight={7} />
        <h1 className="display mt-10 text-[clamp(40px,5.4vw,84px)]">Signal lost</h1>
        <p className="mt-5 max-w-[30em] text-[18px] leading-[1.6] text-muted">This page does not exist, or it has moved. The address may have a typing mistake in it.</p>
        <SmartLink href="/" className="mt-8 inline-flex h-12 items-center rounded-full bg-ink px-6 text-[15px] font-semibold text-on-ink">Go to the home page</SmartLink>
      </div>
    </Page>
  )
}
