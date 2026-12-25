import MarkdownIt from 'markdown-it'

// The same 1 MB the service enforces (MAX_FILE_BYTES in share.ts). It is repeated here so this file has no imports from the site
// and can be tested by the Worker's runner.
const MAX_FILE_BYTES = 1_048_576

// Raw HTML is switched off, so a tag in the Markdown is shown as text and cannot add a script, form, or frame. markdown-it's own
// link check also refuses javascript:, vbscript:, file: and most data: addresses. The page is still served inside the Worker's
// sandbox, so this is a second layer.
const md = new MarkdownIt({ html: false, linkify: true, typographer: false })

// A link to another site opens in a new tab, as it does on the HTML side. Inside the frame it would load in the frame instead,
// where the sandbox's opaque origin makes some sites refuse it. The Worker's sandbox allows popups to escape it, so the new tab
// is an ordinary page. A link to a spot on the same page (#heading) stays in the frame so it can scroll.
const defaultLinkOpen = md.renderer.rules.link_open ?? ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const token = tokens[idx]!
  if (!(token.attrGet('href') ?? '').startsWith('#')) {
    token.attrSet('target', '_blank')
    token.attrSet('rel', 'noopener noreferrer')
  }
  return defaultLinkOpen(tokens, idx, options, env, self)
}

const STYLE = `
:root{color-scheme:light dark}
body{margin:0 auto;max-width:46rem;padding:1rem;font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e293b;background:#fff;overflow-wrap:anywhere}
h1,h2,h3,h4{line-height:1.25;margin:1.6em 0 .5em}
h1{font-size:1.9rem;margin-top:.5em}
img{max-width:100%;height:auto}
pre{overflow-x:auto;padding:.75rem;background:#f1f5f9;border-radius:6px}
code{font:.9em ui-monospace,Menlo,Consolas,monospace;background:#f1f5f9;padding:.1em .3em;border-radius:4px}
pre code{padding:0;background:none}
blockquote{margin:1em 0;padding:.1em 1em;border-left:4px solid #cbd5e1;color:#475569}
table{border-collapse:collapse;display:block;overflow-x:auto;max-width:100%}
th,td{border:1px solid #cbd5e1;padding:.4rem .7rem;text-align:left}
a{color:#0369a1}
@media (prefers-color-scheme:dark){body{color:#e2e8f0;background:#0f172a}pre,code{background:#1e293b}blockquote{color:#94a3b8;border-color:#475569}th,td{border-color:#475569}a{color:#7dd3fc}}
`.replace(/\n/g, '')

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// The title is the first level one heading, or the file name without its extension.
export function titleFor(source: string, fileName: string): string {
  const heading = /^#[ \t]+(.+?)[ \t#]*$/m.exec(source)
  const text = (heading?.[1] ?? fileName.replace(/\.(md|markdown)$/i, '')).replace(/[*_`[\]]/g, '').trim()
  return (text || 'Shared page').slice(0, 120)
}

export function markdownToPage(source: string, fileName: string): string {
  const body = md.render(source)
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(titleFor(source, fileName))}</title><style>${STYLE}</style></head><body>${body}</body></html>`
}

export type MarkdownCheck = { ok: true; html: string } | { ok: false; message: string }

export async function convertMarkdownFile(file: File): Promise<MarkdownCheck> {
  if (!/\.(md|markdown)$/i.test(file.name)) return { ok: false, message: 'Choose a .md or .markdown file.' }
  if (file.size === 0) return { ok: false, message: 'That file is empty.' }
  // A Markdown file is smaller than its page, but a file this large cannot fit once converted, so refuse before reading it.
  if (file.size > MAX_FILE_BYTES) return { ok: false, message: 'That file is larger than 1 MB.' }
  let source: string
  try {
    source = new TextDecoder('utf-8', { fatal: true, ignoreBOM: false }).decode(await file.arrayBuffer())
  } catch {
    return { ok: false, message: 'That file is not valid UTF-8 text.' }
  }
  const html = markdownToPage(source, file.name)
  if (new Blob([html]).size > MAX_FILE_BYTES) return { ok: false, message: 'That page is larger than 1 MB once converted.' }
  return { ok: true, html }
}
