/* The SQL database. On a host this is the PostgreSQL that DATABASE_URL names; on your computer it is the same
   PostgreSQL running inside Node, saved in local-data/. The tables create themselves. */

/** An error whose message can be shown to the person. */
export class Problem extends Error {
  constructor(message, status = 400, extra = {}) {
    super(message)
    Object.assign(this, { status, extra })
  }
}

const TABLES = `
  create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    username text not null unique,
    password_hash text not null,
    settings_hash text,                      -- the ADMIN_PASSWORD this account was last set from
    created_at timestamptz not null default now()
  );
  create table if not exists sessions (
    id text primary key,                     -- a hash of the cookie, never the cookie itself
    user_id uuid not null references users on delete cascade,
    csrf text not null,
    expires_at timestamptz not null
  );
  create table if not exists content_versions (  -- the newest row is what the website shows
    id integer generated always as identity primary key,
    content json not null,
    author text not null,
    note text not null default '',
    created_at timestamptz not null default now()
  );
  create table if not exists messages (
    id uuid primary key default gen_random_uuid(),
    type text not null,                      -- contact, join or sponsor
    fields json not null,
    read boolean not null default false,
    created_at timestamptz not null default now()
  );
  create table if not exists media (
    url text primary key,
    name text not null,
    mime text not null,
    bytes integer not null,
    width integer,
    height integer,
    author text not null,
    created_at timestamptz not null default now(),
    data bytea not null
  );
  create table if not exists visits (
    day date not null,
    page text not null,
    count integer not null default 0,
    primary key (day, page)
  );
  create table if not exists settings (key text primary key, value text not null);
  create table if not exists attempts (       -- slows down password guessing and form floods
    key text primary key,
    count integer not null,
    expires_at timestamptz not null
  );`

const address = process.env.DATABASE_URL || process.env.POSTGRES_URL
export const connected = Boolean(address) || !(process.env.VERCEL || process.env.UART_SERVER)

async function open() {
  if (address) {
    const { default: postgres } = await import('postgres')
    const url = new URL(address)
    const local = /^(localhost|127\.0\.0\.1)$/.test(url.hostname)
    // Connections are encrypted, except on the same machine or when the address ends in ?sslmode=disable
    const mode = url.searchParams.get('sslmode')
    const ssl = local || mode === 'disable' ? false : mode === 'verify-full' ? mode : 'require'
    url.search = '' // hosts add options here that not every driver understands
    const sql = postgres(url.href, { ssl, max: 5, idle_timeout: 20, connect_timeout: 15, prepare: false, onnotice: () => {} })
    const runner = (q) => (text, values = []) => q.unsafe(text, values)
    return { query: runner(sql), script: (text) => sql.unsafe(text), begin: (work) => sql.begin((tx) => work(runner(tx))) }
  }
  const { PGlite } = await import('@electric-sql/pglite')
  const lite = await PGlite.create(process.env.UART_DATA_DIR || 'local-data')
  const runner = (q) => async (text, values = []) => (await q.query(text, values)).rows
  return { query: runner(lite), script: (text) => lite.exec(text), begin: (work) => lite.transaction((tx) => work(runner(tx))) }
}

let opening
async function database() {
  if (!connected) throw new Problem('The database is not connected yet. Open /admin to see how to connect it.', 503)
  opening ??= open().then(async (db) => {
    // The lock keeps two servers that start together from creating the same table twice
    await db.script(`begin; select pg_advisory_xact_lock(72101); ${TABLES} commit;`)
    return db
  })
  try { return await opening } catch (error) {
    opening = undefined // try again on the next request
    throw error
  }
}

/** Runs one SQL command and returns its rows. Values always go in separately, as $1, $2… */
export const query = async (text, values) => (await database()).query(text, values)
export const first = async (text, values) => (await query(text, values))[0]
/** Several commands that succeed or fail together: transaction(async (query) => …) */
export const transaction = async (work) => (await database()).begin(work)

export async function getSetting(key) {
  return (await first('select value from settings where key = $1', [key]))?.value ?? ''
}
export const setSetting = (key, value) => query('insert into settings values ($1, $2) on conflict (key) do update set value = excluded.value', [key, value])
