/* Pages made of one or two existing sections */
import { useState } from 'react'
import { siteContent } from '../data/siteContent'
import { Markdown } from '../lib/markdown'
import { Reveal } from '../lib/motion'
import InquiryForm from '../components/InquiryForm'
import Media from '../components/Media'
import SectionHead from '../components/SectionHead'
import Advisors from '../sections/Advisors'
import Contact from '../sections/Contact'
import Join from '../sections/Join'
import Projects from '../sections/Projects'
import Proposal from '../sections/Proposal'
import Sponsors from '../sections/Sponsors'
import Team from '../sections/Team'
import Page from './Page'

const c = siteContent
const person = [
  { name: 'name', label: 'Your name', half: true, autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', half: true, autoComplete: 'email' },
]

export const ProjectsPage = () => <Page title={c.projects.title} description={c.projects.subtitle}><Projects className="mb-28 md:mb-40" /></Page>
export const TeamPage = () => <Page title={c.team.title} description={c.team.text}><Team /></Page>
export const AdvisorsPage = () => <Page title={c.advisors.title} description={c.advisors.text}><Advisors /></Page>

const FormPanel = ({ id, title, text, children }) => (
  <section id={id} className="shell scroll-mt-24 pb-28 md:pb-40">
    <div className="grid gap-10 rounded-[26px] bg-stone p-6 md:grid-cols-[1fr_1.35fr] md:gap-14 md:p-[52px]">
      <div>
        <h2 className="display text-[clamp(36px,3.800vw,60px)] text-balance">{title}</h2>
        <p className="mt-5 text-[clamp(16px,1.15vw,18px)] leading-[1.7] text-muted">{text}</p>
      </div>
      <div className="relative">{children}</div>
    </div>
  </section>
)

export const ContactPage = () => (
  <Page title={c.contact.title}>
    <Contact className="pb-3 md:pb-5" />
    <FormPanel id="message" title="Send a message" text="Questions, visits, collaborations: write to the team and we will reply by email.">
      <InquiryForm type="contact" button="Send message" done={{ title: 'Message sent', text: 'Thank you. The team will reply to the email address you gave.' }} fields={[...person, { name: 'subject', label: 'Subject' }, { name: 'message', label: 'Message', type: 'textarea' }]} />
    </FormPanel>
  </Page>
)

export function SponsorPage() {
  const { proposal, tiers, partnerText, contactNote } = c.sponsors
  const [level, setLevel] = useState('')
  return (
    <Page title={c.nav.cta.label} description={partnerText}>
      <Sponsors />
      {proposal && <Proposal onSelect={setLevel} />}
      <FormPanel id="inquiry" title={c.nav.cta.label} text={contactNote}>
        <InquiryForm type="sponsor" button="Send inquiry" preset={{ level }} done={{ title: 'Inquiry sent', text: 'Thank you for your interest. The team will get back to you by email.' }} fields={[...person, { name: 'organization', label: 'Organization', half: true, autoComplete: 'organization' }, { name: 'level', label: 'Partnership level', type: 'select', half: true, options: [...(proposal?.packages ?? tiers).map((t) => t.name), 'Not sure yet'] }, { name: 'message', label: 'How would you like to support the team?', type: 'textarea' }]} />
      </FormPanel>
    </Page>
  )
}

export function JoinPage() {
  const j = c.join
  return (
    <Page title={c.nav.items.find((l) => l.href === '/join')?.label} description={j.text}>
      <Join />
      <section className="shell pb-28 md:pb-40">
        <Reveal as="h2" className="display text-[clamp(38px,4.4vw,72px)]">{j.stepsTitle}</Reveal>
        <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {j.steps.map((x, i) => (
            <Reveal as="li" key={x.title} delay={i * 0.07} className="rounded-[26px] bg-stone p-7">
              <span className="display text-[44px] text-accent">{i + 1}</span>
              <h3 className="mt-6 text-[20px] font-semibold tracking-[-.02em]">{x.title}</h3>
              <p className="mt-2 text-[15px] leading-[1.6] text-muted">{x.description}</p>
            </Reveal>
          ))}
        </ol>
      </section>
      {!j.external && (
        <FormPanel id="apply" title={j.formTitle} text={j.formText}>
          {j.accepting ? (
            <InquiryForm
              type="join"
              button="Submit application"
              done={{ title: 'Application sent', text: 'Thank you for applying. A team lead will contact you by email.' }}
              fields={[
                { name: 'first_name', label: 'First name', half: true, autoComplete: 'given-name' },
                { name: 'last_name', label: 'Last name', half: true, autoComplete: 'family-name' },
                { name: 'email', label: 'UIU email', type: 'email', half: true, autoComplete: 'email' },
                { name: 'department', label: 'Department', half: true },
                { name: 'team', label: 'Preferred sub-team', type: 'select', options: j.positions.filter((p) => p.open).map((p) => p.name) },
                { name: 'message', label: 'Why do you want to join?', type: 'textarea' },
              ]}
            />
          ) : <p className="rounded-[20px] bg-panel p-8 text-[18px] leading-[1.6] font-medium">Applications are closed right now. Follow the news page to hear when the next intake opens.</p>}
        </FormPanel>
      )}
    </Page>
  )
}

export const GalleryPage = () => (
  <Page title={c.gallery.title} description={c.gallery.subtitle}>
    <div className="shell pb-28 md:pb-40">
      <SectionHead title={c.gallery.title} text={c.gallery.subtitle} />
      <ul className="mt-10 gap-3 sm:columns-2 md:mt-14 lg:columns-3">
        {c.gallery.items.map((g) => (
          <Reveal as="li" key={g.image + g.caption} amount={0.05} className="mb-3 break-inside-avoid">
            <figure className="overflow-hidden rounded-[20px] bg-stone">
              <Media src={g.image} alt={g.caption} className={g.image ? 'h-auto!' : 'aspect-[3/2]'} />
              {g.caption && <figcaption className="px-5 py-3.5 text-[15px] font-medium">{g.caption}</figcaption>}
            </figure>
          </Reveal>
        ))}
      </ul>
    </div>
  </Page>
)

export const LegalPage = ({ page }) => (
  <Page title={page.title}>
    <div className="mx-auto w-[min(720px,100%-2.500rem)] pb-28 md:pb-40">
      <h1 className="display text-[clamp(42px,5.4vw,84px)]">{page.title}</h1>
      <div className="mt-9 text-[18px] leading-[1.75]"><Markdown>{page.body}</Markdown></div>
    </div>
  </Page>
)
