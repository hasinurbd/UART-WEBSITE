import { useContext } from 'react'
import { siteContent } from '../data/siteContent'
import { Reveal } from '../lib/motion'
import { PageContext, SmartLink } from '../lib/ui'
import DotMap from '../components/DotMap'
import { ArrowUp } from '../components/Icons'

export default function Contact({ className = '' }) {
  const contact = siteContent.contact
  const Title = useContext(PageContext) ? 'h1' : 'h3'
  return (
    <section id="contact" className={`shell ${className}`}>
      <Reveal amount={0.15} className="grid items-center gap-10 rounded-[26px] bg-stone p-7 md:grid-cols-2 md:gap-6 md:p-[52px]">
        <div>
          <Title className="display text-[clamp(44px,5vw,82px)] leading-[.98]!">{contact.title}</Title>
          <p className="mt-8 max-w-[31ch] text-[clamp(16px,1.3vw,19px)] leading-[1.5] text-muted">{contact.address}</p>
          <ul className="mt-5 text-[clamp(16px,1.3vw,19px)] font-medium">
            <li><a href={`mailto:${contact.email}`} className="inline-block py-1 break-all underline-offset-4 hover:underline">{contact.email}</a></li>
            <li><a href={contact.phoneHref} className="inline-block py-1 underline-offset-4 hover:underline">{contact.phone}</a></li>
          </ul>
          <SmartLink href={contact.link.href} className="mt-8 inline-flex items-center gap-1.5 text-[14px] font-bold">{contact.link.label} <ArrowUp /></SmartLink>
        </div>
        {contact.mapsKey ? (
          <iframe
            title={`Map: ${contact.address}`}
            src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(contact.mapsKey)}&q=${encodeURIComponent(contact.address)}`}
            loading="lazy"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-[clamp(300px,34vw,440px)] w-full rounded-[20px] border-0"
          />
        ) : (
          <DotMap markers={[contact.marker]} className="mx-auto w-full max-w-[330px]" />
        )}
      </Reveal>
    </section>
  )
}
