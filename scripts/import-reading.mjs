import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const source = process.argv[2]
if (!source) {
  console.error('Usage: node scripts/import-reading.mjs <path-to-exotics-src/content/articles>')
  process.exit(1)
}

// The public catalogue is the allowlist. Never enumerate manuscripts or books.
const catalogue = JSON.parse(await readFile(new URL('../src/data/library.json', import.meta.url), 'utf8'))
const output = new URL('../public/reading/', import.meta.url)
const frontmatter = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n/
const unpublished = /^(?:(?:draft|private|hidden|unpublished):\s*['"]?(?:true|yes|1)|published:\s*['"]?(?:false|no|0)|(?:status|visibility):\s*['"]?(?:private|draft|hidden|unpublished))\b/im
const privateContent = /<!--|^:::|^\[\/\/\]:|\b(?:password|api[_ -]?key|secret[_ -]?key|localhost|unpublished|private|draft)\b|(?:یادداشت|توضیح)\s+(?:داخلی|خصوصی)|منتشر نشود|گذرواژه|رمز عبور|محرمانه/im
const publicLink = /^\/(?:(?:articles|books|news)\/[a-z0-9-]+|[a-z-]+-vet|visit)\/?$/
const articles = new Map()

for (const item of catalogue) {
  if (item.kind !== 'article') continue
  const slug = /^\/articles\/([a-z0-9][a-z0-9-]*)$/.exec(item.url)?.[1]
  if (!slug || articles.has(slug)) throw new Error('Invalid or duplicate article path')
  const file = await readFile(join(source, slug + '.md'), 'utf8')
  const header = frontmatter.exec(file)
  if (!header) throw new Error(`Missing metadata for ${slug}`)
  if (unpublished.test(header[1])) continue
  const markdown = file.slice(header[0].length).trim()
  if (!markdown || privateContent.test(markdown) || /!\[|<\/?[a-z][^>]*>/i.test(markdown)) {
    throw new Error(`Review content before publishing ${slug}`)
  }
  for (const [, href] of markdown.matchAll(/\]\(([^)]*)\)/g)) {
    if (!publicLink.test(href)) throw new Error(`Review link before publishing ${slug}`)
  }
  articles.set(slug, markdown)
}

if (!articles.size) throw new Error('No public articles found')
await mkdir(output, { recursive: true })
for (const [slug, markdown] of articles) {
  await writeFile(new URL(slug + '.json', output), JSON.stringify({ markdown }) + '\n')
}
console.log(`Imported ${articles.size} public articles to public/reading/`)
