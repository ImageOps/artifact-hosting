// Local record of pages uploaded from this machine. No login, so this file is the only place the delete token lives.
// Mode 0600 so other users on the machine cannot read the tokens.

import { mkdir, readFile, rename, writeFile, chmod } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export interface StoredPage {
  id: string
  link: string
  name: string
  token: string
  expiresAt: string
}

export function storePath(): string {
  return process.env.ARTIFACTHOSTING_STORE ?? join(homedir(), '.artifacthosting', 'pages.json')
}

export async function readStore(path: string = storePath()): Promise<StoredPage[]> {
  try {
    const raw = await readFile(path, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (e): e is StoredPage =>
        typeof e === 'object' && e !== null &&
        typeof (e as StoredPage).id === 'string' &&
        typeof (e as StoredPage).link === 'string' &&
        typeof (e as StoredPage).token === 'string' &&
        typeof (e as StoredPage).expiresAt === 'string',
    )
  } catch {
    return []
  }
}

export async function writeStore(pages: StoredPage[], path: string = storePath()): Promise<void> {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 })
  const tmp = `${path}.${process.pid}.tmp`
  await writeFile(tmp, JSON.stringify(pages, null, 2), { mode: 0o600 })
  await chmod(tmp, 0o600)
  await rename(tmp, path)
}

export async function addPage(page: StoredPage, path: string = storePath()): Promise<void> {
  const pages = await readStore(path)
  pages.push(page)
  await writeStore(pages, path)
}

export async function removePage(id: string, path: string = storePath()): Promise<void> {
  const pages = await readStore(path)
  await writeStore(pages.filter((p) => p.id !== id), path)
}

// Drops entries whose expiry time has passed.
export async function prune(now: number = Date.now(), path: string = storePath()): Promise<StoredPage[]> {
  const pages = await readStore(path)
  const live = pages.filter((p) => {
    const t = Date.parse(p.expiresAt)
    return Number.isNaN(t) || t > now
  })
  if (live.length !== pages.length) await writeStore(live, path)
  return live
}
