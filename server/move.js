/* Puts everything in the database into one file, and back into another database:
     npm run backup                      makes backups/uart-<date>.gz
     npm run restore -- backups/<file>   fills a new, empty database
   The file holds messages and password hashes, so treat it like a password. */
import { createReadStream, mkdirSync } from 'node:fs'
import { open } from 'node:fs/promises'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'
import { createGunzip, createGzip } from 'node:zlib'
import { loadSettings } from './settings.js'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
// Sign-ins and rate limits stay behind: they only last a few hours
const TABLES = { users: 'id', content_versions: 'id', messages: 'id', media: 'url', visits: 'day, page', settings: 'key' }
const KIND = 'uart-backup-1'

const columnsOf = async (query, table) => (await query('select column_name as name, udt_name as type from information_schema.columns where table_schema = current_schema() and table_name = $1 order by ordinal_position', [table]))

async function* everything(query, counts) {
  yield `${JSON.stringify([KIND, new Date().toISOString()])}\n`
  for (const [table, key] of Object.entries(TABLES)) {
    const columns = await columnsOf(query, table)
    const row = columns.map((c) => (c.type === 'bytea' ? `encode(${c.name}, 'base64') as ${c.name}` : `${c.name}::text as ${c.name}`)).join(', ')
    // One row at a time, because each picture can be a few megabytes
    const { count } = (await query(`select count(*)::int as count from ${table}`))[0]
    counts[table] = 0
    for (let at = 0; at < count; at++) {
      const [found] = await query(`select ${row} from ${table} order by ${key} limit 1 offset $1::int`, [at])
      if (!found) break
      counts[table]++
      yield `${JSON.stringify([table, found])}\n`
    }
  }
}

async function backup(db) {
  const name = `uart-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.gz`
  mkdirSync(join(ROOT, 'backups'), { recursive: true })
  const file = await open(join(ROOT, 'backups', name), 'wx', 0o600)
  const counts = {}
  await db.transaction(async (query) => {
    await query('set transaction isolation level repeatable read') // nothing changes halfway through
    await pipeline(Readable.from(everything(query, counts)), createGzip(), file.createWriteStream())
  })
  console.log(`Saved backups/${name}: ${told(counts)}.`)
}

async function restore(db, path) {
  if (!path) throw new Error('Name the backup file: npm run restore -- backups/<file>')
  const lines = createInterface({ input: createReadStream(path).pipe(createGunzip()), crlfDelay: Infinity })[Symbol.asyncIterator]()
  if (JSON.parse((await lines.next()).value ?? '[]')[0] !== KIND) throw new Error('That is not a backup of this website.')
  const counts = Object.fromEntries(Object.keys(TABLES).map((t) => [t, 0]))
  await db.transaction(async (query) => {
    const [used] = await query('select (select count(*) from content_versions) + (select count(*) from messages) + (select count(*) from media) + (select greatest(count(*) - 1, 0) from users) as rows')
    if (Number(used.rows)) throw new Error('This database already has saved content, messages, uploads or team accounts, so nothing was changed. Restore into a new, empty database.')
    for (const table of ['sessions', 'users', 'visits', 'settings']) await query(`delete from ${table}`)
    const known = {}
    for await (const line of lines) {
      const [table, row] = JSON.parse(line)
      if (!Object.hasOwn(TABLES, table)) throw new Error(`This backup has a table this version does not know: ${table}.`)
      known[table] ??= await columnsOf(query, table)
      const columns = known[table].filter((c) => c.name in row)
      const values = columns.map((c, i) => (c.type === 'bytea' ? `decode($${i + 1}::text, 'base64')` : `$${i + 1}::text::${c.type}`))
      await query(`insert into ${table} (${columns.map((c) => c.name).join(', ')}) overriding system value values (${values.join(', ')})`, columns.map((c) => row[c.name]))
      counts[table]++
    }
    await query("select setval(pg_get_serial_sequence('content_versions', 'id'), (select coalesce(max(id), 0) + 1 from content_versions), false)")
  })
  console.log(`Restored ${told(counts)}.`)
}

const told = (n) => `${n.content_versions} saved versions, ${n.media} uploads, ${n.messages} messages, ${n.users} accounts`

loadSettings(ROOT)
const db = await import('./db.js')
try {
  const [what, path] = process.argv.slice(2)
  await (what === 'restore' ? restore(db, path) : backup(db))
  process.exit(0)
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
