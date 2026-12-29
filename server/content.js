/* Site content: reading, checking, saving and version history. */
import seed from '../src/data/siteData.json' with { type: 'json' }
import { connected, first, Problem, query, transaction } from './db.js'

const KEEP = 40
// Lists the page cannot be drawn without
const NEEDS_ENTRIES = ['content.navigation.primary_links', 'content.vision_section.items', 'content.team_section.filters', 'content.projects_section.filters']

const isGroup = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const kind = (v) => (Array.isArray(v) ? 'list' : isGroup(v) ? 'group' : { string: 'text', boolean: 'yes/no', number: 'number' }[typeof v] ?? 'nothing')

const NEWEST = 'select id, content from content_versions order by id desc limit 1'

/** What the website shows, with its version number. Version 0 is the content that comes with the code. */
export async function getContent() {
  const row = connected && (await first(NEWEST))
  return row ? { version: row.id, content: withNewFields(row.content, seed) } : { version: 0, content: seed }
}

/** Adds fields that a newer version of the site introduced to content saved by an older one. */
function withNewFields(value, template) {
  if (isGroup(template) && isGroup(value)) {
    const next = { ...value }
    for (const [key, inner] of Object.entries(template)) if (key !== 'specs') next[key] = key in value ? withNewFields(value[key], inner) : inner
    return next
  }
  if (Array.isArray(template) && Array.isArray(value) && isGroup(template[0])) return value.map((entry) => withNewFields(entry, blank(template[0])))
  return value
}
/** Same shape, nothing filled in. */
const blank = (v) => (isGroup(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, blank(x)])) : { list: [], text: '', 'yes/no': false }[kind(v)] ?? v)

const safeAddress = (a) => a === '' || /^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)[^\s<>"]*$/i.test(a)

/** Compares content with the shape the page expects, so that a bad save can never break the site. */
function check(value, template, path = 'content') {
  if (path.endsWith('hero_image')) return [value].flat().every((v) => typeof v === 'string' && safeAddress(v)) ? [] : [`${path}: needs a picture or video address`]
  if (kind(value) !== kind(template)) return [`${path}: expected ${kind(template)}, got ${kind(value)}`]
  if (typeof value === 'string') {
    if (value.length > 120_000) return [`${path}: too long`]
    return /\.(url|\w*_url|href|linkedin|image|poster|logo|gallery\[\d+\])$/.test(path) && !safeAddress(value) ? [`${path}: must start with https:// or /`] : []
  }
  if (Array.isArray(value)) {
    if (!value.length && NEEDS_ENTRIES.includes(path)) return [`${path}: needs at least one entry`]
    if (value.length > 1000) return [`${path}: too many entries`]
    return template.length ? value.flatMap((entry, i) => check(entry, template[0], `${path}[${i}]`)) : []
  }
  if (!isGroup(value)) return []
  if (path.endsWith('.specs')) return Object.entries(value).filter(([, v]) => typeof v !== 'string').map(([k]) => `${path}.${k}: expected text`)
  return Object.entries(template).flatMap(([k, inner]) => (k in value ? check(value[k], inner, `${path}.${k}`) : [`${path}.${k}: missing`]))
}

/** Every page needs its own address. */
function checkAddresses(c) {
  const lists = { Projects: [c.projects_section.projects, 'name'], Blog: [c.blog_section.posts, 'title'], News: [c.news_and_blog, 'title'], 'Legal pages': [c.legal_pages, 'title'] }
  return Object.entries(lists).flatMap(([where, [entries, title]]) => {
    const seen = new Map()
    return entries.flatMap((x) => {
      const twin = seen.get(x.slug)
      seen.set(x.slug, x[title])
      if (!x[title].trim()) return [`${where}: every entry needs a ${title}.`]
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug)) return [`${where}: the page address of “${x[title]}” may only have small letters, numbers and dashes.`]
      return twin === undefined ? [] : [`${where}: “${x[title]}” and “${twin}” have the same page address. Change one of them.`]
    })
  })
}

/** Saves new content if nobody else saved in the meantime. Returns the new version. */
export async function saveContent(next, basedOn, author, note = '') {
  let problems = check(next, seed)
  if (!problems.length) problems = checkAddresses(next)
  if (problems.length) throw new Problem(`Not saved. ${problems.slice(0, 3).join(' ')}`, 422, { problems: problems.slice(0, 20) })
  return transaction(async (query) => {
    await query('select pg_advisory_xact_lock(72102)') // one save at a time
    const [now] = await query(NEWEST)
    if (basedOn !== null && basedOn !== (now?.id ?? 0)) throw new Problem('Someone else saved changes while you were editing. Reload to get them, then make your change again.', 409)
    const add = async (...row) => (await query('insert into content_versions (content, author, note) values ($1::text::json, $2, $3) returning id', row))[0].id
    if (!now) await add(JSON.stringify(seed), 'UART', 'Original content')
    const id = await add(JSON.stringify(next), author, note)
    await query('delete from content_versions where id not in (select id from content_versions order by id desc limit $1::int)', [KEEP])
    return id
  })
}

export const history = () => query('select id, author as by, note, created_at as at from content_versions order by id desc')
export async function fromHistory(id) {
  const row = await first('select content from content_versions where id::text = $1', [id ?? ''])
  if (!row) throw new Problem('That version is no longer kept.', 404)
  return withNewFields(row.content, seed)
}
