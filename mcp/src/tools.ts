import { readFile, stat } from 'node:fs/promises'
import { basename, extname, isAbsolute } from 'node:path'
import { markdownToPage } from './shared/share-markdown.js'
import { toLinkName } from './shared/share-name.js'
import { ClientError, deleteRemote, errorText, updateRemote, uploadFile, type PageFile } from './client.js'
import { addPage, prune, readStore, removePage, type StoredPage } from './store.js'

export const MAX_FILE_BYTES = 5_242_880
export const EXPIRIES = ['1h', '24h', '7d', '30d'] as const
export type Expiry = (typeof EXPIRIES)[number]

export const ID_PATTERN = /^[A-Za-z0-9_-]{22}$/

export interface ToolResult {
  text: string
  outcome: 'ok' | 'failed' | 'blocked'
}

// Accepts a view link, manage link or bare id and returns the 22 character id.
export function parseId(input: string): string | null {
  const trimmed = input.trim()
  if (ID_PATTERN.test(trimmed)) return trimmed
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || (url.hostname !== 'artifacthosting.com' && !url.hostname.endsWith('.artifacthosting.com'))) return null
  const view = /^\/p\/([A-Za-z0-9_-]{22})(?:\/|$)/.exec(url.pathname)
  if (view) return view[1]!
  const del = /^#([A-Za-z0-9_-]{22})\.[A-Za-z0-9_-]{22}$/.exec(url.hash)
  if (url.pathname === '/manage/' || url.pathname === '/manage') return del ? del[1]! : null
  return null
}

// Reads a local file and returns the page or PDF to send, or the reason it cannot be sent.
async function readPage(path: string): Promise<PageFile | ToolResult> {
  if (!isAbsolute(path)) return { text: 'path must be an absolute path to a local file', outcome: 'failed' }
  const ext = extname(path).toLowerCase()
  const isHtml = ext === '.html' || ext === '.htm'
  const isMd = ext === '.md' || ext === '.markdown'
  const isPdf = ext === '.pdf'
  if (!isHtml && !isMd && !isPdf) return { text: 'Choose an .html, .htm, .md, .markdown or .pdf file.', outcome: 'failed' }

  let bytes: Uint8Array
  try {
    const info = await stat(path)
    if (!info.isFile()) return { text: 'That path is not a file.', outcome: 'failed' }
    if (info.size === 0) return { text: 'That file is empty.', outcome: 'failed' }
    if (info.size > MAX_FILE_BYTES) return { text: 'That file is larger than 5 MB.', outcome: 'failed' }
    bytes = new Uint8Array(await readFile(path))
  } catch {
    return { text: `Could not read ${path}.`, outcome: 'failed' }
  }

  if (isPdf) {
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== '%PDF-') return { text: 'That file is not a PDF.', outcome: 'failed' }
    return { bytes, type: 'application/pdf' }
  }

  let html: Uint8Array
  if (isMd) {
    let source: string
    try {
      source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes)
    } catch {
      return { text: 'That file is not valid UTF-8 text.', outcome: 'failed' }
    }
    const page = markdownToPage(source, basename(path))
    html = new TextEncoder().encode(page)
    if (html.byteLength > MAX_FILE_BYTES) return { text: 'That page is larger than 5 MB once converted.', outcome: 'failed' }
  } else {
    try {
      new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(bytes)
    } catch {
      return { text: 'That file is not valid UTF-8 text.', outcome: 'failed' }
    }
    html = bytes
  }
  return { bytes: html, type: 'text/html' }
}

export async function uploadPage(path: string, expiry: Expiry, name?: string): Promise<ToolResult> {
  if (!EXPIRIES.includes(expiry)) return { text: 'expiry must be 1h, 24h, 7d or 30d', outcome: 'failed' }
  const file = await readPage(path)
  if ('outcome' in file) return file

  const linkName = toLinkName(name ?? basename(path), file.type === 'application/pdf' ? '' : '.html')
  try {
    const result = await uploadFile(file, expiry, linkName)
    const deleteLink = `${new URL(result.viewUrl).origin}/manage/#${result.id}.${result.deleteToken}`
    try {
      await addPage({ id: result.id, link: result.viewUrl, name: result.name, token: result.deleteToken, expiresAt: result.expiresAt })
    } catch {
      // Upload worked; only the local delete record failed. Say so in the result rather than fail the upload.
      return {
        text: `Link: ${result.viewUrl}\nExpires: ${result.expiresAt}\nManage link (save it now; local copy failed to save): ${deleteLink}`,
        outcome: 'ok',
      }
    }
    return {
      text: `Link: ${result.viewUrl}\nExpires: ${result.expiresAt}\nManage link (save it; list_pages on this machine shows it again until the page expires): ${deleteLink}`,
      outcome: 'ok',
    }
  } catch (err) {
    if (err instanceof ClientError) return { text: errorText(err), outcome: 'failed' }
    return { text: 'Upload failed.', outcome: 'failed' }
  }
}

export async function updatePage(linkOrId: string, path: string): Promise<ToolResult> {
  const id = parseId(linkOrId)
  if (!id) return { text: 'That is not a link or page id from artifacthosting.com.', outcome: 'failed' }
  const entry = (await readStore()).find((p) => p.id === id)
  if (!entry) {
    return { text: 'No token for this page on this machine. Replacing it needs the saved manage link, or the machine that uploaded it.', outcome: 'blocked' }
  }
  const file = await readPage(path)
  if ('outcome' in file) return file
  try {
    const result = await updateRemote(id, entry.token, file)
    if (result === 'gone') return { text: 'That page has expired or was deleted. Upload the file as a new page.', outcome: 'failed' }
    return { text: `Page replaced. The link is the same: ${entry.link}\nExpires: ${result.expiresAt}`, outcome: 'ok' }
  } catch (err) {
    if (err instanceof ClientError) return { text: errorText(err), outcome: 'failed' }
    return { text: 'Update failed.', outcome: 'failed' }
  }
}

export async function deletePage(linkOrId: string): Promise<ToolResult> {
  const id = parseId(linkOrId)
  if (!id) return { text: 'That is not a link or page id from artifacthosting.com.', outcome: 'failed' }
  const pages = await readStore()
  const entry = pages.find((p) => p.id === id)
  if (!entry) {
    return {
      text: 'No delete token for this page on this machine. Deleting needs the saved manage link, or the machine that uploaded it.',
      outcome: 'blocked',
    }
  }
  try {
    const outcome = await deleteRemote(id, entry.token)
    // The page is gone either way. A failed cleanup only leaves a stale row that list_pages drops at expiry.
    await removePage(id).catch(() => undefined)
    return { text: outcome === 'deleted' ? 'Page deleted.' : 'Page was already gone.', outcome: 'ok' }
  } catch (err) {
    if (err instanceof ClientError) return { text: errorText(err), outcome: 'failed' }
    return { text: 'Delete failed.', outcome: 'failed' }
  }
}

export async function listPages(now: number = Date.now()): Promise<ToolResult> {
  const live = await prune(now)
  if (live.length === 0) return { text: 'No pages uploaded from this machine are still online.', outcome: 'ok' }
  const lines = live.map((p) => `${p.link}  expires ${p.expiresAt}  manage link ${new URL(p.link).origin}/manage/#${p.id}.${p.token}`)
  return { text: lines.join('\n'), outcome: 'ok' }
}
