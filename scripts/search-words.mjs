// Collects the words of every article for the site search: public/search-words.json. Runs before dev and build.
import {readFile,writeFile} from 'node:fs/promises'
import {articles} from '../src/catalog.ts'
import {packBodies} from '../src/search.ts'
const texts=await Promise.all(articles.map(async a=>[a.id,JSON.parse(await readFile(new URL('../public/reading/'+a.id.slice(8)+'.json',import.meta.url),'utf8')).markdown]))
await writeFile(new URL('../public/search-words.json',import.meta.url),JSON.stringify(packBodies(texts)))
console.log('search words: '+texts.length+' articles')
