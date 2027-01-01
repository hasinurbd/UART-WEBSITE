/**
 * Maps the content (siteData.json, or the same shape from the API) onto the page sections.
 *
 * Copy and images  → siteData.json, or the backend. An empty image field ("") shows a
 *                    placeholder; a URL or '/media/file.webp' fills the slot.
 *                    Image slots also accept .mp4 / .webm / .mov.
 * Links and layout → this file.
 */
import { fallBack, getData } from './loadContent'

/* Placeholder colors, used only while an image field is empty */
const TINT = { navy: ['#35598f', '#12264c'], teal: ['#2f7f88', '#0d4350'], orange: ['#c76a30', '#74340f'], sky: ['#5b93c4', '#285a8c'], slate: ['#56617c', '#262e45'] }
const TONE = ['#e2e8f0', '#d3e2f0', '#d2e6e6', '#f3ddcd', '#dcdcee', '#dfe5dd']

/* Where the drone is in our own project pictures, so that a narrow crop on phones keeps it in view */
const FOCUS = { '/media/projects/raven-field.webp': '46% 45%', '/media/projects/raven.webp': '87% 50%', '/media/projects/aether.webp': '27% 50%' }

export const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const withoutArrow = (s) => s.replace(/\s*[→↗]\s*$/, '')

function build(data) {
  const { site_meta: site, navigation, objective_section: objective, timeline_section: timeline, gallery_section: gallery, legal_pages: legal, hero_section: hero, who_we_are_section: who, flagship_specs_section: flagship, vision_section: vision, projects_section: lab, news_and_blog: news, advisors_mentioned: advisors, contact_info: contact, engineering_section: engineering, news_section: newsHead, blog_section: blog, advisors_section: advisorsHead, team_section: team, join_section: join, sponsors_section: partners } = data

  const linkFor = (href) => navigation.primary_links.find((l) => l.href === href) ?? { label: href.slice(1), href }
  const heroImage = [hero.hero_image].flat()[0] ?? '' // older saves kept a list here

  const projects = lab.projects.map((p, i) => ({ ...p, href: `/projects/${p.slug || slug(p.name)}`, focus: FOCUS[p.image], tint: [TINT.navy, TINT.orange, TINT.teal][i % 3] }))

  const people = new Map(team.members.map((m) => [m.name, m]))
  const posts = blog.posts.map((p, i) => ({
    ...p,
    href: `/blog/${p.slug || slug(p.title)}`,
    note: [p.date, p.read_time].filter(Boolean).join(', '),
    people: (p.authors ?? []).map((name) => people.get(name) ?? { name }),
    tint: [TINT.navy, TINT.teal, TINT.slate, TINT.sky][i % 4],
  }))
  const articles = news.map((n, i) => ({
    ...n,
    href: `/news/${n.slug || slug(n.title)}`,
    note: n.date,
    body: n.content,
    people: [],
    tint: [TINT.sky, TINT.teal, TINT.slate][i % 3],
  }))
  const advisorCards = advisors.map((a, i) => ({ ...a, tint: [TINT.teal, TINT.slate, TINT.navy][i % 3] }))

  const sponsor = linkFor('/sponsor')
  const phoneHref = `tel:${contact.phone.replace(/[^+\d]/g, '')}`
  const mapsUrl = contact.maps_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contact.address)}`
  const story = (n) => ({ title: n.title, text: n.note, image: n.image, tint: n.tint, style: 'story', href: n.href })

  /** What opens under each header item. An item without an entry here is a plain link. */
  const panels = {
    '/projects': { layout: 'projects', projects, all: { title: 'All projects', text: lab.subtitle, label: lab.label, href: '/projects' } },
    '/advisors': { cards: advisorCards.map((a) => ({ title: a.name, text: a.role, image: a.image, focus: '50% 0%', tint: a.tint, style: 'photo', href: '/advisors' })), footer: [{ title: advisorsHead.title, text: advisorsHead.subtitle, href: '/advisors' }] },
    '/team': { cards: who.highlights.map((h) => ({ title: h.title, text: h.description, href: '/team' })), footer: [{ title: team.title, text: team.subtitle, href: '/team' }] },
    '/join': { cards: join.steps.slice(0, 4).map((x) => ({ title: x.title, text: x.description, href: '/join' })), footer: [{ title: join.apply_label, text: join.positions_note, href: join.apply_url || '/join#apply' }] },
    '/blog': { cards: posts.slice(0, 3).map(story), footer: [{ title: 'All articles', text: blog.subtitle, href: '/blog' }] },
    '/news': { cards: articles.slice(0, 3).map(story), footer: [{ title: 'All news', text: newsHead.subtitle, href: '/news' }] },
    '/contact': {
      cards: [
        { title: 'Email', text: contact.email, href: `mailto:${contact.email}` },
        { title: 'Phone', text: contact.phone, href: phoneHref },
        { title: 'Address', text: contact.address, href: mapsUrl },
      ],
      footer: [{ title: 'Send a message', text: 'Questions, visits, collaborations: write to the team.', href: '/contact' }],
    },
  }

  const siteContent = {
    meta: { title: site.brand_name, description: hero.subheadline, favicon: site.favicon_url },
    brand: { name: site.short_name, fullName: site.brand_name, emblem: site.logo_url },

    nav: {
      cta: sponsor,
      items: navigation.primary_links.filter((l) => l.href !== '/sponsor').map((l) => ({ ...l, panel: panels[l.href] })),
    },

    hero: {
      title: hero.headline,
      subtitle: hero.subheadline,
      stats: hero.stats,
      // Our own clips have a still picture next to them, shown until the video starts
      scene: { src: heroImage, poster: /^\/media\/.*\.mp4$/.test(heroImage) ? heroImage.replace('.mp4', '.webp') : undefined, tint: TINT.navy, mark: false },
    },

    /* x / y = center of the item in % of the section; depth = parallax strength; scale = text size */
    showcase: {
      title: flagship.badge.charAt(0) + flagship.badge.slice(1).toLowerCase(),
      text: flagship.description,
      image: { src: flagship.image, alt: `${site.short_name} drone`, x: 50, y: 83, depth: 0.3, cutout: /cutout|\.png/.test(flagship.image) },
      specs: flagship.specs,
      // x, y: center in % of the section. w: width in vw. small: [x in %, y and w in vw] on phones, where only these float.
      parts: [
        { part: 'propeller', x: 12, y: 20, w: 15, depth: 0.55, rotate: -6, small: [21, 20, 34] },
        { part: 'controller', x: 29, y: 13, w: 9.5, depth: 0.25, rotate: -4, small: [53, 14, 21] },
        { part: 'lidar', x: 71, y: 14, w: 11, depth: 0.3, rotate: 5, small: [82, 24, 25] },
        { part: 'battery', x: 89, y: 25, w: 13, depth: 0.75, rotate: 6, small: [80, 50, 29] },
        { part: 'computer', x: 17, y: 50, w: 13, depth: 0.45, rotate: -5, small: [21, 48, 30] },
        { part: 'mission', x: 83, y: 54, w: 15, depth: 0.95, rotate: 4, small: [50, 41, 31] },
        { part: 'payload', x: 9.5, y: 80, w: 9.5, depth: 0.9, rotate: 0 },
        { part: 'camera', x: 71.5, y: 77, w: 7, depth: 0.2, rotate: 0 },
        { part: 'gps', x: 89, y: 83, w: 10, depth: 0.85, rotate: -5 },
        { part: 'radio', x: 28.5, y: 79, w: 5.2, depth: 0.35, rotate: 4 },
      ],
    },

    engineering: { title: engineering.title, subtitle: engineering.subtitle, text: engineering.description, image: engineering.image, points: engineering.points },

    vision: {
      title: vision.title,
      steps: vision.items.map((v, i) => ({ number: v.number, title: v.title, text: v.description, media: { src: v.image ?? '', alt: '', tone: TONE[i % TONE.length] } })),
    },

    objective: { title: objective.title, text: objective.description, link: { label: objective.link_label, href: objective.link_url }, image: objective.image, video: objective.video },
    timeline,

    projects: {
      label: lab.label,
      title: lab.title,
      subtitle: lab.subtitle,
      counters: Object.entries(lab.summary_counters).map(([key, value]) => ({ label: key.replaceAll('_', ' '), value })),
      filters: lab.filters, // the first filter shows the first `topCount` projects, the second shows all
      topCount: 3,
      items: projects,
    },

    contact: {
      title: linkFor('/contact').label,
      address: contact.address,
      email: contact.email,
      phone: contact.phone,
      phoneHref,
      link: { label: withoutArrow(contact.maps_cta), href: mapsUrl },
      marker: [90.4497, 23.7978], // [longitude, latitude] of UIU, Madani Avenue, Badda
      mapsKey: data.integrations?.google_maps_api_key || import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '',
    },

    whoWeAre: {
      title: who.title,
      paragraphs: who.description.split('\n\n'),
      stats: who.stats ?? [],
      highlights: who.highlights,
      link: { label: linkFor('/join').label, href: '/join' },
      gallery: { label: 'See more moments', href: '/gallery' },
      photos: [who.image, ...gallery.items.slice(1, 5).map((g) => g.image)].filter(Boolean).map((src) => ({ src, alt: '' })),
      secondsPerPhoto: 4,
    },

    team: {
      title: team.title,
      text: team.subtitle,
      filters: team.filters, // the first filter shows everyone
      members: team.members.map((m) => ({ ...m, groups: team.filters.filter((f) => (f === 'Leadership' ? m.badge !== 'Member' : m.team.includes(f))) })),
    },

    // On the home page the latest three news get tall cards and the next ones the grid below them
    news: { id: 'news', title: newsHead.title, text: newsHead.subtitle, items: articles, all: { label: `All ${articles.length} updates`, href: '/news' } },
    blog: { id: 'blog', title: blog.title, text: blog.subtitle, items: posts, all: { label: `All ${posts.length} articles`, href: '/blog' } },
    advisors: { id: 'advisors', title: advisorsHead.title, text: advisorsHead.subtitle, people: advisorCards },
    gallery,
    legal: legal.map((l) => ({ ...l, href: `/${l.slug || slug(l.title)}` })),

    join: {
      label: join.label,
      title: join.title,
      text: join.description,
      // apply_url sends people to an outside form (e.g. Google Forms) instead of the built-in one
      apply: { label: join.apply_label, href: join.apply_url || '/join#apply' },
      external: !!join.apply_url,
      accepting: join.accepting,
      formTitle: join.form_title,
      formText: join.form_text,
      stepsTitle: join.steps_title,
      steps: join.steps,
      positionsTitle: join.positions_title,
      positionsNote: join.positions_note,
      positions: join.positions,
      reasonsTitle: join.reasons_title,
      reasonsNote: join.reasons_note,
      reasons: join.reasons,
    },

    sponsors: {
      title: partners.title,
      logos: partners.sponsors,
      partnerTitle: partners.partner_title,
      partnerText: partners.partner_description,
      benefits: partners.benefits,
      tiers: partners.tiers,
      contactNote: partners.contact_note,
      cta: sponsor,
      proposal: partners.proposal && {
        ...partners.proposal,
        contacts: partners.proposal.contacts
          .map((name) => people.get(name) ?? advisorCards.find((a) => a.name === name))
          .filter(Boolean)
          .map((x) => ({ name: x.name, role: x.badge ?? x.role, image: x.image, email: x.email, linkedin: x.linkedin })),
      },
    },

    footer: {
      title: site.tagline,
      text: site.footer_tagline,
      cta: sponsor,
      columns: [
        { title: 'Quick links', links: navigation.footer_quick_links.map((label) => navigation.primary_links.find((l) => l.label === label) ?? { label, href: `/${slug(label)}` }) },
        { title: 'Projects', links: projects.map((p) => ({ label: p.name, href: p.href })) },
        { title: 'Legal', links: legal.map((l) => ({ label: l.title, href: `/${l.slug || slug(l.title)}` })) },
      ],
      social: Object.entries(site.social_links ?? {}).filter(([, url]) => url).map(([name, url]) => ({ label: { facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube' }[name] ?? name, url })),
      legal: [site.copyright, site.institution],
      scene: { src: site.footer_image, focus: '50% 62%', tint: TINT.navy },
    },

    sponsorModal: {
      eyebrow: site.brand_name,
      title: sponsor.label,
      qrValue: `mailto:${contact.email}`,
      background: { src: site.footer_image, focus: '50% 60%', tint: TINT.navy },
      closeLabel: 'Close',
    },

    cookies: {
      button: 'Cookie preferences',
      title: 'Cookie preferences',
      text: 'Choose which cookies we can use. You can change this at any time.',
      options: [
        { id: 'necessary', title: 'Necessary', text: 'Keeps the site working. Always on.', locked: true },
        { id: 'analytics', title: 'Analytics', text: 'Shows us which pages are useful.' },
        { id: 'marketing', title: 'Marketing', text: 'Helps us show relevant ads elsewhere.' },
      ],
      save: 'Save choices',
      acceptAll: 'Accept all',
      closeLabel: 'Close',
    },
  }

  /* Everything the search button can find */
  const plain = (md = '') => md.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*_>]/g, '')
  const searchIndex = [
    ...projects.map((p) => ({ group: 'Projects', title: p.name, text: `${p.status}, ${p.year}. ${p.description}`, more: [p.about, ...Object.entries(p.specs).flat(), ...p.systems.flatMap((x) => [x.title, x.text, ...x.points])].join(' '), href: p.href })),
    ...navigation.primary_links.map((l) => ({ group: 'Pages', title: l.label, text: '', href: l.href })),
    { group: 'Pages', title: gallery.title, text: gallery.subtitle, more: 'gallery photos pictures', href: '/gallery' },
    ...articles.map((n) => ({ group: 'News', title: n.title, text: n.date, more: `${n.category} ${plain(n.content)}`, href: n.href })),
    ...posts.map((p) => ({ group: 'Blog', title: p.title, text: p.note, more: `${p.category} ${p.excerpt} ${p.authors.join(' ')} ${plain(p.body)}`, href: p.href })),
    ...advisors.map((a) => ({ group: 'Advisors', title: a.name, text: `${a.role}, ${a.position}`, more: a.bio, href: '/advisors' })),
    ...team.members.map((m) => ({ group: 'Team', title: m.name, text: `${m.badge}, ${m.team}`, more: m.department, href: '/team' })),
    ...join.positions.map((p) => ({ group: 'Join us', title: p.name, text: p.description, more: p.skills.join(' '), href: '/join' })),
    ...partners.sponsors.map((x) => ({ group: 'Sponsors', title: x.name, text: '', more: 'sponsor partner', href: '/#our-sponsors' })),
    ...(partners.proposal?.packages ?? []).map((t) => ({ group: 'Sponsorship', title: `${t.name} package`, text: t.perks.join(', '), href: '/sponsor#packages' })),
    ...partners.tiers.map((t) => ({ group: 'Sponsorship', title: t.name, text: t.perks.join(', '), href: '/#sponsors' })),
    ...vision.items.map((v) => ({ group: vision.title, title: v.title, text: v.description, href: '/#vision' })),
    ...flagship.specs.map((x) => ({ group: 'Drone specs', title: x.label, text: x.value, href: '/#flagship' })),
    ...engineering.points.map((p) => ({ group: 'Engineering', title: engineering.title, text: p, href: '/#engineering' })),
    ...timeline.items.map((t) => ({ group: timeline.title, title: t.title, text: `${t.date}. ${t.description}`, href: '/#timeline' })),
    ...legal.map((l) => ({ group: 'Legal', title: l.title, text: '', href: `/${l.slug || slug(l.title)}` })),
    { group: 'Contact', title: 'Address', text: contact.address, more: `${contact.email} ${contact.phone} map location`, href: '/contact' },
  ]

  return { siteContent, searchIndex }
}

let built
try { built = build(getData()) } catch (error) {
  console.error('The saved content could not be used, so the built-in content is shown.', error)
  await fallBack()
  built = build(getData())
}
export const { siteContent, searchIndex } = built
