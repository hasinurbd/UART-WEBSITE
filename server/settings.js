import { existsSync } from 'node:fs'
import { join } from 'node:path'

/** Reads .env.local and .env, if they are there. Settings made on the host itself come first. */
export function loadSettings(folder) {
  for (const name of ['.env.local', '.env']) if (existsSync(join(folder, name))) process.loadEnvFile(join(folder, name))
}
