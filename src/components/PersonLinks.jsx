import { LinkedIn, Mail } from './Icons'

/** Email and LinkedIn buttons, each shown only once it has been filled in. They sit on the bottom edge of a flex-column card. */
export default function PersonLinks({ name, email, linkedin }) {
  const links = [email && ['Email', `mailto:${email}`, Mail], linkedin && ['LinkedIn', linkedin, LinkedIn]].filter(Boolean)
  if (!links.length) return null
  return (
    <p className="mt-auto flex gap-2 pt-3">
      {links.map(([label, href, Icon]) => (
        <a key={label} href={href} title={label} aria-label={`${label}: ${name}`} {...(label === 'LinkedIn' && { target: '_blank', rel: 'noreferrer' })} className="grid h-9 w-9 place-items-center rounded-full border border-line bg-stone text-ink transition-colors duration-200 hover:border-ink hover:bg-ink hover:text-on-ink"><Icon className="h-4 w-4" /></a>
      ))}
    </p>
  )
}
