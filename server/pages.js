/* Fills in each page's own title, description and picture, so that links shared on Facebook,
   WhatsApp or in a search look right. Also makes the sitemap. */
import { readFile } from 'node:fs/promises'
import seed from '../src/data/siteData.json' with { type: 'json' }
import { getContent } from './content.js'

const picture = (p) => (/\.(webp|jpe?g|png)$/i.test(p ?? '') ? p : '')
const tidy = (text) => String(text).replace(/\s+/g, ' ').trim()
const safe = (text) => tidy(text).replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`)
const plain = (text) => tidy(String(text).replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*]/g, ''))

/** address → [title, description, picture] */
function pagesOf(c) {
  const label = (href) => c.navigation.primary_links.find((l) => l.href === href)?.label ?? ''
  return new Map([
    ['/', ['', c.hero_section.subheadline]],
    ['/projects', [c.projects_section.title, c.projects_section.subtitle]],
    ['/advisors', [label('/advisors'), c.advisors_section.subtitle]],
    ['/team', [label('/team'), c.team_section.subtitle, c.who_we_are_section.image]],
    ['/join', [label('/join'), c.join_section.description]],
    ['/blog', [c.blog_section.title, c.blog_section.subtitle]],
    ['/news', [c.news_section.title, c.news_section.subtitle]],
    ['/contact', [label('/contact'), c.contact_info.address]],
    ['/sponsor', [label('/sponsor'), c.sponsors_section.partner_description]],
    ['/gallery', [c.gallery_section.title, c.gallery_section.subtitle, c.gallery_section.items[0]?.image]],
    ...c.projects_section.projects.map((p) => [`/projects/${p.slug}`, [p.name, p.description, p.image]]),
    ...c.blog_section.posts.map((p) => [`/blog/${p.slug}`, [p.title, p.excerpt, p.image]]),
    ...c.news_and_blog.map((n) => [`/news/${n.slug}`, [n.title, n.content, n.image]]),
    ...c.legal_pages.map((l) => [`/${l.slug}`, [l.title, l.body]]),
  ])
}

/** Puts the tags for one page into index.html. `base` is the site's address, for example https://example.com */
export function withMeta(html, path, c, base) {
  const admin = /^\/admin(\/|$)/.test(path)
  const page = admin ? ['Dashboard'] : pagesOf(c).get(path)
  const [title, about, image] = page ?? ['Page not found']
  const full = title ? `${title} | ${c.site_meta.short_name}` : c.site_meta.brand_name
  let text = plain(about || c.hero_section.subheadline)
  if (text.length > 200) text = `${text.slice(0, 199).replace(/\s+\S*$/, '')}…`
  const src = picture(image) || picture(c.projects_section.projects[0]?.image) || '/media/uart-badge.webp'
  const tags = [`<title>${safe(full)}</title>`, `<meta name="description" content="${safe(text)}" />`]
  if (admin || !page) tags.push('<meta name="robots" content="noindex" />')
  else {
    const og = { type: /^\/(blog|news)\//.test(path) ? 'article' : 'website', site_name: c.site_meta.brand_name, title: title || full, description: text, url: base + path, image: /^https?:/.test(src) ? src : base + src }
    tags.push(`<link rel="canonical" href="${safe(base + path)}" />`, ...Object.entries(og).map(([k, v]) => `<meta property="og:${k}" content="${safe(v)}" />`), '<meta name="twitter:card" content="summary_large_image" />')
  }
  return { found: Boolean(page), html: html.replace(/<!--meta-->.*?<!--\/meta-->/s, () => tags.join('\n    ')) }
}

const template = () => readFile(new URL('../dist/index.html', import.meta.url), 'utf8')

export async function sendPage(path, base) {
  if (/^\/(assets|media)\//.test(path)) return new Response('Not found', { status: 404 })
  // Even with the database down, every page opens
  const { content: c } = await getContent().catch((error) => { console.error('UART site:', error); return { content: seed } })
  // Vercel keeps a copy for a minute and refreshes it in the background
  const headers = { 'Cache-Control': 'no-cache', 'Vercel-CDN-Cache-Control': 'max-age=60, stale-while-revalidate=86400' }
  if (path === '/sitemap.xml') {
    const list = [...pagesOf(c).keys()].map((p) => `  <url><loc>${safe(base + p)}</loc></url>\n`).join('')
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list}</urlset>\n`, { headers: { ...headers, 'Content-Type': 'application/xml; charset=utf-8' } })
  }
  const { found, html } = withMeta(await template(), path, c, base)
  return new Response(html, { status: found ? 200 : 404, headers: { ...headers, 'Content-Type': 'text/html; charset=utf-8' } })
}
