import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { test, beforeEach } from 'node:test'
import { readStore, storePath } from '../dist/store.js'
import { PLUGIN_UA } from '../dist/client.js'
import { deletePage, listPages, parseId, updatePage, uploadPage } from '../dist/tools.js'

let dir
let htmlPath
let mdPath
let calls

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'ah-mcp-'))
  process.env.ARTIFACTHOSTING_STORE = join(dir, 'pages.json')
  htmlPath = join(dir, 'report.html')
  mdPath = join(dir, 'notes.md')
  await writeFile(htmlPath, '<!doctype html><title>r</title><p>hi</p>')
  await writeFile(mdPath, '# Notes\n\nHello **world**')
  calls = []
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), init })
    const u = String(url)
    if (u.includes('/api/pages') && init.method === 'POST') {
      return new Response(JSON.stringify({ id: 'AAAAAAAAAAAAAAAAAAAAAA', name: 'report.html', viewUrl: 'https://artifacthosting.com/p/AAAAAAAAAAAAAAAAAAAAAA/report.html', expiresAt: '2026-12-26T00:00:00.000Z', deleteToken: 'BBBBBBBBBBBBBBBBBBBBBB' }), { status: 201, headers: { 'Content-Type': 'application/json' } })
    }
    if (u.includes('/api/pages/') && init.method === 'DELETE') return new Response(JSON.stringify({ deleted: true }), { status: 200 })
    if (u.includes('/api/mcp/event')) return new Response('{"counted":true}', { status: 200 })
    return new Response('{}', { status: 500 })
  }
})

const root = join(import.meta.dirname, '..', '..')
const noSite = existsSync(join(root, 'src', 'lib')) ? false : 'the site source is not in this repository'

test('shared converter and name rules match the site source', { skip: noSite }, async () => {
  for (const name of ['share-markdown.ts', 'share-name.ts']) {
    const src = await readFile(join(root, 'src', 'lib', name), 'utf8')
    const copy = await readFile(join(root, 'mcp', 'src', 'shared', name), 'utf8')
    assert.equal(copy, src, name)
  }
})

test('upload html posts bytes with expiry, name and plugin User-Agent, stores entry mode 0600', async () => {
  const r = await uploadPage(htmlPath, '24h')
  assert.equal(r.outcome, 'ok')
  assert.match(r.text, /https:\/\/artifacthosting\.com\/p\/AAAAAAAAAAAAAAAAAAAAAA\/report\.html/)
  assert.match(r.text, /\/manage\/#AAAAAAAAAAAAAAAAAAAAAA\.BBBBBBBBBBBBBBBBBBBBBB/)
  const post = calls.find((c) => c.init.method === 'POST')
  assert.match(post.url, /expiry=24h/)
  assert.match(post.url, /name=report/)
  assert.equal(post.init.headers['User-Agent'], PLUGIN_UA)
  assert.equal(post.init.headers['Content-Type'], 'text/html')
  const info = await stat(storePath())
  assert.equal(info.mode & 0o777, 0o600)
  const pages = await readStore()
  assert.equal(pages.length, 1)
  assert.equal(pages[0].token, 'BBBBBBBBBBBBBBBBBBBBBB')
})

test('upload markdown converts with the site converter before upload', async () => {
  const r = await uploadPage(mdPath, '1h')
  assert.equal(r.outcome, 'ok')
  const post = calls.find((c) => c.init.method === 'POST')
  const body = new TextDecoder().decode(post.init.body)
  assert.match(body, /<!doctype html>/)
  assert.match(body, /<h1>Notes<\/h1>/)
  assert.match(body, /<strong>world<\/strong>/)
})

test('a PDF is sent unchanged as a PDF, with a link name that has no ending', async () => {
  const pdfPath = join(dir, 'Q4 Report.pdf')
  const bytes = Buffer.concat([Buffer.from('%PDF-1.7\n'), Buffer.from([0xff, 0xfe, 0x00])])
  await writeFile(pdfPath, bytes)
  assert.equal((await uploadPage(pdfPath, '7d')).outcome, 'ok')
  const post = calls.find((c) => c.init.method === 'POST')
  assert.equal(post.init.headers['Content-Type'], 'application/pdf')
  assert.equal(new URL(post.url).searchParams.get('name'), 'q4-report')
  assert.deepEqual(Buffer.from(post.init.body), bytes)

  const base = globalThis.fetch
  let put
  globalThis.fetch = async (url, init = {}) => {
    if (init.method !== 'PUT') return base(url, init)
    put = init
    return new Response('{"updated":true,"expiresAt":"2026-12-26T00:00:00.000Z"}', { status: 200 })
  }
  assert.equal((await updatePage('AAAAAAAAAAAAAAAAAAAAAA', htmlPath)).outcome, 'ok')
  assert.equal(put.headers['Content-Type'], 'text/html')
  assert.equal((await updatePage('AAAAAAAAAAAAAAAAAAAAAA', pdfPath)).outcome, 'ok')
  assert.equal(put.headers['Content-Type'], 'application/pdf')
})

test('a file named .pdf that is not a PDF is refused before any request', async () => {
  const fake = join(dir, 'fake.pdf')
  await writeFile(fake, '<script>1</script>')
  assert.match((await uploadPage(fake, '1h')).text, /not a PDF/)
  assert.equal(calls.length, 0)
})

test('expiry is required and only the three values pass', async () => {
  const r = await uploadPage(htmlPath, '2h')
  assert.equal(r.outcome, 'failed')
  assert.equal(calls.length, 0)
})

test('relative path and wrong extension refused before any request', async () => {
  assert.equal((await uploadPage('report.html', '1h')).outcome, 'failed')
  assert.equal((await uploadPage(join(dir, 'x.txt'), '1h')).outcome, 'failed')
  assert.equal(calls.length, 0)
})

test('refused upload writes no store entry', async () => {
  globalThis.fetch = async () => new Response('{"error":"upload_rejected"}', { status: 400 })
  const r = await uploadPage(htmlPath, '24h')
  assert.equal(r.outcome, 'failed')
  assert.deepEqual(await readStore(), [])
})

test('delete uses the stored token; link alone with no token sends nothing', async () => {
  await uploadPage(htmlPath, '24h')
  calls.length = 0
  const ok = await deletePage('https://artifacthosting.com/p/AAAAAAAAAAAAAAAAAAAAAA/report.html')
  assert.equal(ok.outcome, 'ok')
  const del = calls.find((c) => c.init.method === 'DELETE')
  assert.equal(del.init.headers.Authorization, 'Bearer BBBBBBBBBBBBBBBBBBBBBB')

  const none = await deletePage('https://artifacthosting.com/p/CCCCCCCCCCCCCCCCCCCCCC/x.html')
  assert.equal(none.outcome, 'blocked')
  assert.equal(calls.filter((c) => c.init.method === 'DELETE').length, 1)
})

test('update sends the new page with the stored token and keeps the link', async () => {
  await uploadPage(htmlPath, '24h')
  const base = globalThis.fetch
  let answer = () => new Response('{"updated":true,"expiresAt":"2026-12-26T00:00:00.000Z"}', { status: 200 })
  const puts = []
  globalThis.fetch = async (url, init = {}) => {
    if (init.method !== 'PUT') return base(url, init)
    puts.push({ url: String(url), init })
    return answer()
  }
  const r = await updatePage('https://artifacthosting.com/p/AAAAAAAAAAAAAAAAAAAAAA/report.html', mdPath)
  assert.equal(r.outcome, 'ok')
  assert.match(r.text, /\/p\/AAAAAAAAAAAAAAAAAAAAAA\/report\.html/)
  assert.match(puts[0].url, /\/api\/pages\/AAAAAAAAAAAAAAAAAAAAAA$/)
  assert.equal(puts[0].init.headers.Authorization, 'Bearer BBBBBBBBBBBBBBBBBBBBBB')
  assert.match(new TextDecoder().decode(puts[0].init.body), /<h1>Notes<\/h1>/)

  assert.equal((await updatePage('CCCCCCCCCCCCCCCCCCCCCC', htmlPath)).outcome, 'blocked')
  assert.equal((await updatePage('AAAAAAAAAAAAAAAAAAAAAA', join(dir, 'x.txt'))).outcome, 'failed')
  assert.equal(puts.length, 1)

  answer = () => new Response('{"error":"too_many_updates"}', { status: 409 })
  assert.match((await updatePage('AAAAAAAAAAAAAAAAAAAAAA', htmlPath)).text, /20 times/)
  answer = () => new Response('{"error":"not_found"}', { status: 404 })
  assert.match((await updatePage('AAAAAAAAAAAAAAAAAAAAAA', htmlPath)).text, /expired or was deleted/)
})

test('delete removes the entry, so list_pages no longer shows the page', async () => {
  await uploadPage(htmlPath, '24h')
  assert.equal((await deletePage('AAAAAAAAAAAAAAAAAAAAAA')).outcome, 'ok')
  assert.deepEqual(await readStore(), [])
  assert.match((await listPages(Date.parse('2026-12-25T00:00:00.000Z'))).text, /No pages/)
})

test('a page that is already gone leaves the local list too', async () => {
  await uploadPage(htmlPath, '24h')
  const base = globalThis.fetch
  globalThis.fetch = async (url, init = {}) => (init.method === 'DELETE' ? new Response('{}', { status: 404 }) : base(url, init))
  assert.match((await deletePage('AAAAAAAAAAAAAAAAAAAAAA')).text, /already gone/)
  assert.deepEqual(await readStore(), [])
})

test('the User-Agent and the server version come from package.json', async () => {
  const pkg = JSON.parse(await readFile(join(import.meta.dirname, '..', 'package.json'), 'utf8'))
  assert.equal(PLUGIN_UA, `artifacthosting-mcp/${pkg.version}`)
})

test('parseId accepts view link, delete link and bare id', () => {
  assert.equal(parseId('AAAAAAAAAAAAAAAAAAAAAA'), 'AAAAAAAAAAAAAAAAAAAAAA')
  assert.equal(parseId('https://artifacthosting.com/p/AAAAAAAAAAAAAAAAAAAAAA/x.html'), 'AAAAAAAAAAAAAAAAAAAAAA')
  assert.equal(parseId('https://artifacthosting.com/manage/#AAAAAAAAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB'), 'AAAAAAAAAAAAAAAAAAAAAA')
  assert.equal(parseId('https://evil.example/p/AAAAAAAAAAAAAAAAAAAAAA'), null)
})

test('list pages reads the local store and drops expired entries', async () => {
  await uploadPage(htmlPath, '24h')
  const live = await listPages(Date.parse('2026-12-25T00:00:00.000Z'))
  assert.match(live.text, /AAAAAAAAAAAAAAAAAAAAAA/)
  const after = await listPages(Date.parse('2026-12-27T00:00:00.000Z'))
  assert.match(after.text, /No pages/)
  assert.deepEqual(await readStore(), [])
})

test('event failure never changes the tool result', async () => {
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, init) => {
    if (String(url).includes('/api/mcp/event')) throw new Error('network down')
    return realFetch(url, init)
  }
  const r = await uploadPage(htmlPath, '24h')
  assert.equal(r.outcome, 'ok')
})

test('server.json for the MCP Registry matches package.json', async () => {
  const pkg = JSON.parse(await readFile(join(root, 'mcp', 'package.json'), 'utf8'))
  const server = JSON.parse(await readFile(join(root, 'mcp', 'server.json'), 'utf8'))
  assert.equal(server.name, pkg.mcpName)
  assert.equal(server.version, pkg.version)
  assert.equal(server.packages[0].identifier, pkg.name)
  assert.equal(server.packages[0].version, pkg.version)
  assert.ok(server.description.length <= 100)
})

test('the Claude Code plugin starts this version of the package', async () => {
  const read = async (...path) => JSON.parse(await readFile(join(root, ...path), 'utf8'))
  const pkg = await read('mcp', 'package.json')
  const plugin = await read('claude-plugin', '.claude-plugin', 'plugin.json')
  const { mcpServers } = await read('claude-plugin', '.mcp.json')
  assert.equal(plugin.version, pkg.version)
  assert.deepEqual(mcpServers.artifacthosting.args, ['-y', `${pkg.name}@${pkg.version}`])
})

async function serverTools() {
  const client = new Client({ name: 'test', version: '0' })
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(root, 'mcp', 'dist', 'index.js')] }))
  const { tools } = await client.listTools()
  await client.close()
  return tools
}

// Tools a user would never start directly. Give the reason next to each name.
const NO_COMMAND = []

test('every tool has a slash command that shows each parameter', async () => {
  for (const tool of await serverTools()) {
    if (NO_COMMAND.includes(tool.name)) continue
    const command = tool.name.split('_')[0]
    const file = join(root, 'claude-plugin', 'skills', command, 'SKILL.md')
    assert.ok(existsSync(file), `${tool.name} needs claude-plugin/skills/${command}/SKILL.md`)
    const skill = await readFile(file, 'utf8')
    assert.ok(skill.includes(`\`${tool.name}\``), `/artifacthosting:${command} does not call ${tool.name}`)
    const hint = skill.match(/^argument-hint: (.+)$/m)?.[1] ?? ''
    const shown = hint.match(/<[^>]+>|\[[^\]]+\]/g) ?? []
    const params = Object.keys(tool.inputSchema.properties ?? {})
    assert.equal(shown.length, params.length, `/artifacthosting:${command} shows "${hint}" but ${tool.name} takes: ${params.join(', ') || 'nothing'}`)
  }
})

test('every tool carries a title and behavior hints', async () => {
  const tools = await serverTools()
  const hints = Object.fromEntries(tools.map((t) => [t.name, [t.annotations?.readOnlyHint, t.annotations?.destructiveHint]]))
  assert.deepEqual(hints, { upload_page: [false, false], update_page: [false, true], delete_page: [false, true], list_pages: [true, false] })
  assert.ok(tools.every((t) => t.annotations.title))
})
