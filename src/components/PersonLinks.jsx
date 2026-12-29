/** Email and LinkedIn, each shown only once it has been filled in. */
export default function PersonLinks({ name, email, linkedin }) {
  const links = [email && ['Email', `mailto:${email}`], linkedin && ['LinkedIn', linkedin]].filter(Boolean)
  if (!links.length) return null
  return (
    <p className="mt-2 flex gap-3 text-[13px] font-semibold">
      {links.map(([label, href]) => (
        <a key={label} href={href} aria-label={`${label}: ${name}`} {...(label === 'LinkedIn' && { target: '_blank', rel: 'noreferrer' })} className="underline underline-offset-4">{label}</a>
      ))}
    </p>
  )
}
