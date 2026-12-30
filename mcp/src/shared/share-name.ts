// Builds the cosmetic last segment of a hosted page link from a file name or a typed link name.
// The upload page and the Worker both import this, so it must not use browser or Node APIs.

const MAX_NAME_LENGTH = 40

// `ending` is '.html' for a page, '' for a PDF link and '.pdf' for the name a downloaded PDF is saved under.
export function toLinkName(input: string, ending: '.html' | '.pdf' | '' = '.html'): string {
  const cleaned = input
    // Only a trailing .html, .htm, .md, .markdown or .pdf counts as an extension. Other dots are ordinary characters,
    // otherwise a typed name like "v1.2-notes" would lose ".2-notes".
    .replace(/\.(html?|md|markdown|pdf)$/i, '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_NAME_LENGTH)
    // The cut can land just after a separator.
    .replace(/-+$/, '')
  return (cleaned || 'page') + ending
}
