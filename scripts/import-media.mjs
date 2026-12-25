import { readFile, mkdir, writeFile, copyFile } from 'node:fs/promises'
import { join, basename } from 'node:path'
import sharp from 'sharp'

const [exoticsDist, vetdoseAnimals] = process.argv.slice(2)
if (!exoticsDist || !vetdoseAnimals) throw Error('Provide exotics/dist and VetDose static/animals directories')
const read = async path => JSON.parse(await readFile(path, 'utf8'))
const library = await read('src/data/library.json')
const photos = await read(join(exoticsDist, 'images/photos/CREDITS.json'))
const animals = await read(join(vetdoseAnimals, 'credits.json'))
const credits = {}
await mkdir('public/photos', {recursive:true})
await mkdir('public/guides', {recursive:true})
for (const item of library) {
  if (item.kind === 'guide') {
    const file = basename(item.url) + '.pdf'
    const pdf = await readFile(join(exoticsDist, 'downloads', file))
    if (pdf.toString('ascii', 0, 5) !== '%PDF-') throw Error(file)
    await writeFile('public/guides/' + file, pdf)
  }
  const file = basename(item.image)
  if (credits[file] || !photos[file]) continue
  const {artist, title, license} = photos[file]
  credits[file] = {artist,title,license,url:'https://commons.wikimedia.org/wiki/'+encodeURIComponent(title.replaceAll(' ','_')).replace('File%3A','File:')}
  await sharp(join(exoticsDist,'images/photos',file)).resize({width:830,withoutEnlargement:true}).webp({quality:81}).toFile('public/photos/'+file.replace('.jpg','.webp'))
}
for (const name of ['dog','cat','horse','cow','sheep','goat','rabbit','bird','turtle','lizard','frog','chicken']) {
  const {artist, file, license, page} = animals[name]
  credits[name+'.webp'] = {artist,title:file,license,url:page}
  await copyFile(join(vetdoseAnimals, name+'.webp'), 'public/photos/'+name+'.webp')
}
await writeFile('src/data/credits.json', JSON.stringify(credits,null,2))
console.log(Object.keys(credits).length, 'photos with credits')
