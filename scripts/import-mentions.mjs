// Which articles speak of which medicine: src/data/mentions.json. Run after import-reading or import-drugs.
import {readFile,writeFile} from 'node:fs/promises'
import {articles,glossary,normalize} from '../src/catalog.ts'
const texts=await Promise.all(articles.map(async a=>[a.id,' '+normalize(JSON.parse(await readFile(new URL('../public/reading/'+a.id.slice(8)+'.json',import.meta.url),'utf8')).markdown)+' ']))
const out={}
for(const drug of glossary){
  // ید، مس، روی are also everyday words, so short Persian names are left out
  const names=[drug.subtitle,...(normalize(drug.title).length>3?[drug.title]:[])].map(s=>' '+normalize(s)+' ')
  const rows=texts.map(([id,text])=>[id.slice(8),names.reduce((n,name)=>n+text.split(name).length-1,0)]).filter(r=>r[1])
  if(rows.length)out[drug.id.slice(5)]=rows.sort((a,b)=>b[1]-a[1]).slice(0,6).map(r=>r[0])
}
await writeFile(new URL('../src/data/mentions.json',import.meta.url),JSON.stringify(out,null,1)+'\n')
console.log(Object.keys(out).length+' medicines are named in articles')
