// node scripts/import-drugs.mjs <vethospital_v2.4_final.zip | vet_drugs_database.json>
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { unzipSync } from 'fflate'

const source = process.argv[2]
if (!source || process.argv.length !== 3) {
  throw new Error('Provide one Vet Hospital glossary ZIP or JSON file.')
}

// Withhold questionable Vet Hospital 2.4 labels from public search until reviewed.
// Remove a key only after checking the corrected source with a veterinary editor.
const pendingReview = new Set([
  // Persian/English pairing, spelling or formulation ambiguity.
  'Esomeprazole', 'Diethylstilbestrol', 'Gamithromycin', 'Tylvalosin', 'Doxyvet',
  'Ofloxacin', 'Terbutaline', 'Dextrose Saline', 'Closulon', 'Dicronazole',
  'Sarolaner', 'Marbofloxacin', 'Orbifloxacin', 'Enalapril', 'Luprostiol',
  'Neo-Squilane', 'Ketoaid', 'Iodine Solution',
  // Source grouping or relevance to veterinary medicines needs review.
  'Maropitant', 'Naloxone', 'Naltrexone', 'Clavulanic Acid',
  'Norflurazon', 'Fenbuconazole',
  // Generic descriptions with no named ingredient.
  'Aminoglycoside Compound', 'Long-Acting Antibiotic', 'Anti-Stress Supplement',
])

async function loadGlossary(path) {
  const extension = extname(path).toLowerCase()
  if (!['.json', '.zip'].includes(extension)) throw new Error('Expected .zip or .json')

  let bytes = await readFile(path)
  if (extension === '.zip') {
    const name = 'vethospital/vet_drugs_database.json'
    const files = unzipSync(bytes, { filter: (entry) => entry.name === name })
    bytes = files[name]
    if (!bytes) throw new Error(`Missing ${name} in the archive.`)
  }
  const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
  if (!Array.isArray(data?.drugs) || !data.drugs.length) {
    throw new Error('Expected a non-empty drugs array in the Vet Hospital glossary.')
  }
  return data.drugs
}

function readLabel(row, field, index) {
  const value = row?.[field]
  if (typeof value !== 'string' || !value.trim() || /[\p{Cc}<>]/u.test(value)) {
    throw new Error(`Invalid ${field} at glossary row ${index + 1}.`)
  }
  return value.trim().normalize('NFC')
}

const rows = await loadGlossary(source)
const glossary = new Map()
for (const [index, row] of rows.entries()) {
  const en = readLabel(row, 'en', index)
  const fa = readLabel(row, 'fa', index)
  const group = readLabel(row, 'type', index)
  // Distinct English names can share a Persian label. Preserve their identity.
  const drug = glossary.get(en) ?? { en, fa, aliases: [], groups: [] }
  if (fa !== drug.fa && !drug.aliases.includes(fa)) drug.aliases.push(fa)
  if (!drug.groups.includes(group)) drug.groups.push(group)
  glossary.set(en, drug)
}

const drugs = [...glossary.values()].filter((drug) => !pendingReview.has(drug.en))
if (!drugs.length) throw new Error('No entries remain after review exclusions.')
const groups = new Set(drugs.flatMap((drug) => drug.groups))
const output = new URL('../src/data/drugs.json', import.meta.url)
await mkdir(new URL('.', output), { recursive: true })
await writeFile(output, JSON.stringify(drugs, null, 2) + '\n')
console.log(`${rows.length} rows, ${glossary.size} distinct names, ${glossary.size - drugs.length} held for review, ${drugs.length} entries, ${groups.size} groups.`)
