// After the build: writes a ready HTML file for every page, and sitemap.xml.
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {clinical,problems} from '../src/clinical.ts'
import {html,head,paths,readFrom} from '../.vite/server/server.js'
const dist=new URL('../dist/',import.meta.url)
const shell=await readFile(new URL('index.html',dist),'utf8')
// First-time visitors can paint the start page without waiting for another round trip.
const styleTag=shell.match(/<link rel="stylesheet"[^>]*href="\/(assets\/[^"]+\.css)"[^>]*>/)
if(!styleTag)throw Error('Missing built stylesheet')
const styles=await readFile(new URL(styleTag[1],dist),'utf8')
const homeShell=shell.replace(styleTag[0],()=>'<style>'+styles+'</style>')
readFrom(async name=>JSON.parse(await readFile(new URL('reading/'+name+'.json',dist),'utf8')).markdown)
const safe=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
function put(page,pattern,value){
  if(!pattern.test(page))throw Error('index.html has no '+pattern)
  return page.replace(pattern,(_,open,close)=>open+safe(value)+close)
}
for(const [id,record] of Object.entries(clinical)){
  const said=problems(id,record,key=>paths.includes(key))
  if(said.length)throw Error('clinical.json, '+id+': '+said.join('، '))
}
const listed=[]
for(const path of paths){
  const h=head(path)
  let page=path?shell:homeShell
  page=put(page,/(<title>)[^<]*(<\/title>)/,h.title)
  for(const name of ['description'])page=put(page,new RegExp(`(<meta name="${name}" content=")[^"]*(")`),h.description)
  page=put(page,/(<link rel="canonical" href=")[^"]*(")/,h.canonical)
  for(const [name,value] of [['title',h.title],['description',h.description],['url',h.canonical],['image',h.image]])
    page=put(page,new RegExp(`(<meta property="og:${name}" content=")[^"]*(")`),value)
  if(h.hidden)page=page.replace('</head>','  <meta name="robots" content="noindex" />\n  </head>')
  const body=await html(path)
  if(!body.includes('<h1'))throw Error('No heading on /'+path)
  if(!page.includes('<div id="root"></div>'))throw Error('index.html has no empty root')
  page=page.replace('<div id="root"></div>',()=>`<div id="root" data-path="${safe(path)}">${body}</div>`)
  const folder=new URL(path?path+'/':'',dist)
  await mkdir(folder,{recursive:true})
  await writeFile(new URL('index.html',folder),page)
  if(!h.hidden&&h.canonical.startsWith('https://vetopedia.ir/'))listed.push(h.canonical)
}
await writeFile(new URL('sitemap.xml',dist),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
  +listed.map(u=>`<url><loc>${safe(u)}</loc></url>`).join('\n')+'\n</urlset>\n')
console.log(paths.length+' pages written, '+listed.length+' in the sitemap')
