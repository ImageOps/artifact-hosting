// Builds the cosmetic last segment of a hosted page link from a file name or a typed link name.
// The upload page and the Worker both import this, so it must not use browser or Node APIs.

const MAX_NAME_LENGTH = 40

export function toLinkName(input: string): string {
  const cleaned = input
    // Only a trailing .html, .htm, .md or .markdown counts as an extension. Other dots are ordinary characters,
    // otherwise a typed name like "v1.2-notes" would lose ".2-notes".
    .replace(/\.(html?|md|markdown)$/i, '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_NAME_LENGTH)
    // The cut can land just after a separator.
    .replace(/-+$/, '')
  return (cleaned || 'page') + '.html'
}
