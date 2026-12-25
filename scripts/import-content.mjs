import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const source = process.argv[2]
if (!source) {
  console.error('Usage: node scripts/import-content.mjs <path-to-exotics-dist>')
  process.exit(1)
}

// Use only the published search index, never the source CMS or patient portal.
const index = JSON.parse(await readFile(join(source, 'search-index.json'), 'utf8'))
if (!Array.isArray(index)) throw new Error('Expected an array in search-index.json')

const isText = value => typeof value === 'string' && value.trim().length > 0
const routes = new Set()
const library = []
for (const item of index) {
  if (!['article', 'book'].includes(item?.type) || item.draft || item.private) continue
  const { title, description, url, type, keywords, timestamp, image } = item
  const route = type === 'book' ? /^\/books\/[a-z0-9][a-z0-9-]*$/ : /^\/articles\/[a-z0-9][a-z0-9-]*$/
  const cover = /^\/images\/(?:(?:photos|books)\/)?[a-z0-9][a-z0-9-]*\.(?:jpg|jpeg|webp|svg|png)$/
  if (!isText(url) || !route.test(url) || !isText(image) || !cover.test(image)) {
    throw new Error('Unexpected public content or image path in search-index.json')
  }
  if (routes.has(url)) throw new Error(`Duplicate URL: ${url}`)
  routes.add(url)

  const guide = url.startsWith('/books/care-guide-')
  if (![title, description, item.category].every(isText) ||
      !Number.isSafeInteger(timestamp) || !Array.isArray(keywords) ||
      !keywords.every(isText) || (guide && keywords.length < 3)) {
    throw new Error(`Invalid metadata for ${url}`)
  }
  library.push({
    title, description, url,
    kind: guide ? 'guide' : type,
    category: guide ? keywords[1] : item.category,
    species: guide ? keywords[2] : '',
    keywords, timestamp, image,
  })
}

if (!library.length) throw new Error('No public library entries found')
const output = new URL('../src/data/', import.meta.url)
await mkdir(output, { recursive: true })
await writeFile(new URL('library.json', output), JSON.stringify(library, null, 2) + '\n')
console.log(`Imported ${library.length} public entries to src/data/library.json`)
