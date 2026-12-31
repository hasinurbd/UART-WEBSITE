/* Accounts, passwords and sessions. The first account comes from ADMIN_EMAIL and ADMIN_PASSWORD. */
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { connected, first, getSetting, Problem, query } from './db.js'

const HOURS = 8
const SAVED_HOURS = 30 * 24 // with "Save my login" ticked
const COST = { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }
const derive = promisify(scrypt)
const sha = (text) => createHash('sha256').update(text).digest('hex')
const same = (a, b) => timingSafeEqual(Buffer.from(sha(String(a))), Buffer.from(sha(String(b))))

async function hash(password) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await derive(password, salt, 32, COST)).toString('hex')}`
}
/** Takes the same time whether or not there is a stored password to compare with. */
async function matches(password, stored) {
  const [salt, want] = (stored ?? `${'0'.repeat(32)}:`).split(':')
  return same((await derive(password, Buffer.from(salt, 'hex'), 32, COST)).toString('hex'), want)
}

/* ---------------------------------------------------------------- slowing down */

/** Visitor address, scrambled with a secret so that no real address is ever stored. */
export async function visitor(req) {
  await query("insert into settings values ('secret', $1) on conflict do nothing", [randomBytes(32).toString('hex')])
  const ip = req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0] ?? ''
  return createHmac('sha256', await getSetting('secret')).update(ip.trim()).digest('hex').slice(0, 16)
}

/** Allows `max` tries in `seconds`, counting this one. */
export async function limit(key, max, seconds, message) {
  const { count } = await first(`
    insert into attempts values ($1, 1, now() + $2::int * interval '1 second')
    on conflict (key) do update set
      count = case when attempts.expires_at < now() then 1 else attempts.count + 1 end,
      expires_at = case when attempts.expires_at < now() then excluded.expires_at else attempts.expires_at end
    returning count`, [key, seconds])
  if (count > max) throw new Problem(message, 429)
}

/* -------------------------------------------------------------------- accounts */

const shown = ({ id, name, username }) => ({ id, name, username })
export const people = () => query('select id, name, username, created_at as created from users order by created_at')

function check(password, username) {
  if (password.length < 10) throw new Problem('Use a password of at least 10 characters.')
  if (password.length > 200) throw new Problem('That password is too long.')
  if (new Set(password).size < 5 || password.toLowerCase() === username) throw new Problem('That password is too easy to guess.')
}

export async function addUser({ name = '', username = '', password = '' }) {
  username = String(username).trim().toLowerCase()
  name = String(name).trim().slice(0, 80)
  if (!name) throw new Problem('Enter a name.')
  if (!/^[a-z0-9._+@-]{3,80}$/.test(username)) throw new Problem('Use an email address, or a username of 3 or more letters, numbers, dots or dashes.')
  check(String(password), username)
  const added = await query('insert into users (name, username, password_hash) values ($1, $2, $3) on conflict do nothing returning id', [name, username, await hash(String(password))])
  if (!added.length) throw new Problem('That username is taken.', 409)
}

export async function removeUser(id, me) {
  if (id === me.id) throw new Problem('You cannot remove your own account.')
  await query('delete from users where id::text = $1', [id ?? ''])
}

/** The account from the server settings. Changing ADMIN_PASSWORD there resets its password. */
async function ownerFromSettings(username, password, known) {
  const { ADMIN_EMAIL = '', ADMIN_PASSWORD = '' } = process.env
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || !same(username, ADMIN_EMAIL.trim().toLowerCase()) || !same(password, ADMIN_PASSWORD)) return null
  // Already used once, and changed in the dashboard since: the old one must not work any more
  if (known?.settings_hash && (await matches(password, known.settings_hash))) return null
  if (known) await query('delete from sessions where user_id = $1', [known.id])
  const hashed = await hash(password)
  return first(`
    insert into users (name, username, password_hash, settings_hash) values ($1, $2, $3, $3)
    on conflict (username) do update set password_hash = excluded.password_hash, settings_hash = excluded.settings_hash
    returning *`, [username.split('@')[0], username, hashed])
}

/* -------------------------------------------------------------------- sessions */

const cookie = (req, value, age) => {
  const secure = new URL(req.url).protocol === 'https:' || req.headers.get('x-forwarded-proto') === 'https'
  return `uart_admin=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`
}
const sessionId = (req) => sha(/(?:^|;\s*)uart_admin=([a-f0-9]{64})/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '')

async function startSession(req, user, save) {
  const hours = save ? SAVED_HOURS : HOURS
  const id = randomBytes(32).toString('hex')
  const csrf = randomBytes(24).toString('hex')
  await query('delete from sessions where expires_at < now()')
  await query('delete from attempts where expires_at < now()')
  await query("insert into sessions values ($1, $2, $3, now() + $4::int * interval '1 hour')", [sha(id), user.id, csrf, hours])
  return { info: { user: shown(user), csrf }, cookie: cookie(req, id, hours * 3600) }
}

const current = (req) => first('select users.*, sessions.csrf, sessions.expires_at from sessions join users on users.id = sessions.user_id where sessions.id = $1 and sessions.expires_at > now()', [sessionId(req)])

/** For the sign-in page: who is signed in, and what the site's owner still has to set up. */
export async function sessionInfo(req) {
  const user = connected && (await current(req))
  if (user) return { user: shown(user), csrf: user.csrf }
  const login = (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) || (connected && (await people()).length)
  return { user: null, csrf: null, missing: [!connected && 'database', !login && 'login'].filter(Boolean), vercel: Boolean(process.env.VERCEL) }
}

export async function requireUser(req) {
  const user = await current(req)
  if (!user) throw new Problem('Your session has ended. Sign in again.', 401)
  if (req.method !== 'GET' && !same(user.csrf, req.headers.get('x-csrf-token') ?? '')) throw new Problem('This page is out of date. Reload it and try again.', 403)
  return user
}

export async function logIn(req, data) {
  const username = String(data.username ?? '').trim().toLowerCase().slice(0, 80)
  const password = String(data.password ?? '').slice(0, 200)
  const tries = [`login:${await visitor(req)}`, `account:${username}`]
  await limit(tries[0], 8, 900, 'Too many tries. Wait 15 minutes, then try again.')
  await limit(tries[1], 30, 900, 'Too many tries. Wait 15 minutes, then try again.')
  const known = await first('select * from users where username = $1', [username])
  const user = (await matches(password, known?.password_hash)) ? known : await ownerFromSettings(username, password, known)
  if (!user) throw new Problem('That email and password do not match.', 401)
  await query('delete from attempts where key = $1 or key = $2', tries)
  return startSession(req, user, data.save === true)
}

export async function logOut(req) {
  await query('delete from sessions where id = $1', [sessionId(req)])
  return cookie(req, '', 0)
}

export async function changePassword(req, user, data) {
  await limit(`password:${user.id}`, 8, 900, 'Too many tries. Wait 15 minutes.')
  if (!(await matches(String(data.current ?? ''), user.password_hash))) throw new Problem('Your current password is not right.', 403)
  const next = String(data.password ?? '')
  check(next, user.username)
  await query('update users set password_hash = $2 where id = $1', [user.id, await hash(next)])
  await query('delete from sessions where user_id = $1', [user.id]) // signs out every other device
  return startSession(req, user, user.expires_at - Date.now() > HOURS * 3600_000)
}
