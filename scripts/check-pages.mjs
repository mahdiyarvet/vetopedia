// Opens every kind of page at several widths: errors, missing files, sideways overflow, tiny buttons, text on text.
// node scripts/check-pages.mjs [folder for pictures]     QA_BASE=http://127.0.0.1:5173/
import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
const out=process.argv[2]||'test-results'
const base=process.env.QA_BASE||'http://127.0.0.1:5173/'
const at=p=>{const [a,q]=p.split('?');return (a?a+'/':'')+(q?'?'+q:'')}
const pages={home:'',explore:'explore',about:'about',credits:'credits',vetref:'vetref',vetdose:'vetdose',vetyab:'vetyab',tools:'tools',saved:'saved',articles:'articles',species:'species',guides:'guides',
 drugs:'drugs',systems:'systems',library:'library',search:'search?q='+encodeURIComponent('ایگوانا'),nothing:'search?q=zzzzqq',lost:'no-such-page',
 dose:'calc/dose',infusion:'calc/infusion',weight:'calc/weight',convert:'calc/convert'}
const sizes=process.env.QA_SIZES?process.env.QA_SIZES.split(',').map(Number):[1440,1024,768,375,320]
const dark=!!process.env.QA_DARK
await mkdir(out,{recursive:true})
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
const bad=[]
try{
 const first=await browser.newPage()
 await first.goto(base+'articles/',{waitUntil:'load'})
 await first.waitForSelector('.photo-card a')
 pages.article=(await first.getAttribute('.photo-card a','href')).replace(/^\/|\/$/g,'')
 for(const [name,list,pick] of [['guide','guides','.animal a'],['species1','species','.animal a'],['drug','drugs','.result a'],['book','library?group='+encodeURIComponent('کتاب'),'.result a']]){
  await first.goto(base+at(list));await first.waitForSelector(pick);await first.waitForTimeout(120)
  const href=await first.getAttribute(pick,'href')
  if(href?.startsWith('/'))pages[name]=href.replace(/^\/|\/$/g,'');else bad.push(name+': link is '+href)
 }
 await first.close()
 const jobs=sizes.flatMap(w=>Object.entries(pages).map(([name,path])=>({w,name,path})))
 async function worker(){
  const page=await browser.newPage()
  let now=''
  page.on('pageerror',e=>bad.push(now+' ERROR '+e.message))
  page.on('console',m=>{if(['error','warning'].includes(m.type()))bad.push(now+' '+m.type()+' '+m.text().slice(0,180))})
  page.on('response',r=>{if(r.status()>=400)bad.push(now+' '+r.status()+' '+r.url())})
  if(dark)await page.addInitScript(()=>{try{localStorage.setItem('vetopedia.theme','dark')}catch{}})
  for(let j;(j=jobs.shift());){
   now=j.name+'@'+j.w
   await page.setViewportSize({width:j.w,height:j.w<600?812:900})
   await page.goto(base+at(j.path),{waitUntil:'load'});await page.waitForLoadState('networkidle')
   await page.evaluate(()=>document.fonts.ready)
   const found=await page.evaluate(()=>{
    const wide=document.documentElement.clientWidth,said=[]
    if(document.documentElement.scrollWidth>wide+1)said.push('page is '+document.documentElement.scrollWidth+' wide in '+wide)
    const scrolls=e=>{for(let p=e.parentElement;p;p=p.parentElement){const s=getComputedStyle(p);if(/auto|scroll|hidden/.test(s.overflowX))return true}return false}
    for(const e of document.querySelectorAll('body *')){
     const s=getComputedStyle(e),b=e.getBoundingClientRect()
     if(!b.width||s.visibility==='hidden'||e.closest('svg,.calc-a11y'))continue
     if((b.right>wide+1||b.left<-1)&&!scrolls(e))said.push('sticks out: '+e.tagName+'.'+e.className)
     if(e.scrollWidth>e.clientWidth+2&&s.overflowX==='visible'&&s.display!=='inline'&&e.clientWidth&&!e.classList.contains('hero-art'))said.push('contents wider: '+e.tagName+'.'+e.className+' '+e.scrollWidth+'>'+e.clientWidth)
     if(wide<600&&e.matches('button,a.primary,a.outline,select,.navitem>a')&&(b.height<34||b.width<34))said.push('small target: '+e.tagName+'.'+e.className+' '+Math.round(b.width)+'x'+Math.round(b.height)+' '+(e.textContent||e.ariaLabel||'').slice(0,20))
    }
    return [...new Set(said)].slice(0,6)
   })
   found.forEach(f=>bad.push(now+' '+f))
   await page.screenshot({path:`${out}/${j.name}-${j.w}${dark?'-dark':''}.png`,fullPage:j.w<=1440,animations:'disabled'})
  }
 }
 const total=jobs.length
 await Promise.all([worker(),worker(),worker()])
 console.log(total+' pages seen, '+new Set(bad).size+' remarks')
}finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,4000))])} // closing can hang on Windows
const tally={};for(const b of new Set(bad)){const m=b.match(/^(\S+)@(\d+) (.*)$/s);const k=m?m[3]:b;(tally[k]??=[]).push(m?m[1]+'@'+m[2]:'')}
for(const [k,v] of Object.entries(tally))console.log('- '+k+'  <'+v.slice(0,8).join(' ')+(v.length>8?' +'+(v.length-8):'')+'>')
process.exit(bad.length?1:0)
