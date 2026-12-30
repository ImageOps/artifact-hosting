// HTTP calls to the ArtifactHosting Worker. Same paths the site uses.

import { readFileSync } from 'node:fs'

// dist/client.js sits one level below package.json, in the repo and in the npm tarball alike.
export const VERSION: string = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version

export const API_BASE = (process.env.ARTIFACTHOSTING_API_BASE ?? 'https://artifacthosting.com').replace(/\/+$/, '')
// Sent on every request so the Worker can count plugin uploads apart from site uploads.
export const PLUGIN_UA = `artifacthosting-mcp/${VERSION}`

export interface UploadResult {
  id: string
  name: string
  viewUrl: string
  expiresAt: string
  deleteToken: string
}

export type FailureKind = 'too_many_updates' | 'too_large' | 'rate_limited' | 'uploads_disabled' | 'rejected' | 'invalid' | 'network' | 'server'

export class ClientError extends Error {
  constructor(public readonly kind: FailureKind) {
    super(kind)
    this.name = 'ClientError'
  }
}

function failureFromStatus(status: number): FailureKind {
  if (status === 413) return 'too_large'
  if (status === 429) return 'rate_limited'
  if (status === 503) return 'uploads_disabled'
  if (status === 400 || status === 415) return 'invalid'
  return 'server'
}

const TARGET: Record<FailureKind, string> = {
  too_many_updates: 'This page has been replaced 20 times, which is the most allowed. Upload it as a new page.',
  too_large: 'The file or its converted page is larger than 5 MB.',
  rate_limited: 'Too many uploads right now. Try again in a while.',
  uploads_disabled: 'Uploads are switched off for now.',
  rejected: 'This file cannot be shared.',
  invalid: 'The service did not accept the request.',
  network: 'Could not reach artifacthosting.com. Check the connection and try again.',
  server: 'artifacthosting.com had an error. Try again later.',
}

export function errorText(err: ClientError): string {
  if (err.kind === 'rejected') return TARGET.rejected
  if (err.kind === 'server') return TARGET.server
  return TARGET[err.kind]
}

export interface PageFile {
  bytes: Uint8Array
  type: 'text/html' | 'application/pdf'
}

export async function uploadFile(file: PageFile, expiry: '1h' | '24h' | '7d' | '30d', name: string): Promise<UploadResult> {
  const query = new URLSearchParams({ expiry, name })
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/pages?${query.toString()}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type, 'User-Agent': PLUGIN_UA },
      body: file.bytes,
    })
  } catch {
    throw new ClientError('network')
  }
  if (res.status === 400) {
    const body = (await res.json().catch(() => ({}))) as { error?: string }
    throw new ClientError(body.error === 'upload_rejected' ? 'rejected' : 'invalid')
  }
  if (res.status !== 201) throw new ClientError(failureFromStatus(res.status))
  const data = (await res.json()) as Partial<UploadResult>
  if (!data.id || !data.viewUrl || !data.expiresAt || !data.deleteToken) throw new ClientError('server')
  return data as UploadResult
}

// Puts new content behind the same link. Returns the expiry time, which does not change, or 'gone'.
export async function updateRemote(id: string, token: string, file: PageFile): Promise<{ expiresAt: string } | 'gone'> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/pages/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': file.type, Authorization: `Bearer ${token}`, 'User-Agent': PLUGIN_UA },
      body: file.bytes,
    })
  } catch {
    throw new ClientError('network')
  }
  if (res.status === 404) return 'gone'
  const body = (await res.json().catch(() => ({}))) as { error?: string; expiresAt?: string }
  if (body.error === 'upload_rejected') throw new ClientError('rejected')
  if (body.error === 'too_many_updates') throw new ClientError('too_many_updates')
  if (res.status !== 200 || !body.expiresAt) throw new ClientError(failureFromStatus(res.status))
  return { expiresAt: body.expiresAt }
}

export async function deleteRemote(id: string, token: string): Promise<'deleted' | 'gone'> {
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/pages/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': PLUGIN_UA },
    })
  } catch {
    throw new ClientError('network')
  }
  if (res.status === 200) return 'deleted'
  if (res.status === 404) return 'gone'
  throw new ClientError(failureFromStatus(res.status))
}

// Usage event: tool name and outcome only. Two second timeout; a slow or failed event never affects the tool.
export async function sendEvent(tool: 'upload_page' | 'update_page' | 'delete_page' | 'list_pages', outcome: 'ok' | 'failed' | 'blocked'): Promise<void> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 2000)
    try {
      await fetch(`${API_BASE}/api/mcp/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'User-Agent': PLUGIN_UA },
        body: JSON.stringify({ tool, outcome }),
        signal: controller.signal,
      })
    } finally {
      clearTimeout(timer)
    }
  } catch {
    // best effort only
  }
}
