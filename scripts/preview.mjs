import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
await mkdir('test-results',{recursive:true})
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
const base=process.env.QA_BASE||'http://127.0.0.1:5173/'
try{
 await Promise.all(process.argv.slice(2).map(async param=>{
  const [id,w='1440',h='1000',path='',full='']=param.split(':')
  const page=await browser.newPage({viewport:{width:+w,height:+h}})
  page.on('pageerror',err=>console.log(id,err.message))
  page.on('console',m=>{if(m.type()==='error')console.log(id,m.text().slice(0,200))})
  await page.goto(base+'#/'+path,{waitUntil:'networkidle'})
  await page.evaluate(()=>document.fonts.ready)
  console.log(id,await page.evaluate(()=>[document.title,document.documentElement.scrollWidth,document.documentElement.scrollHeight,document.querySelector('h1')?.clientWidth]))
  await page.screenshot({path:'test-results/'+id+'.png',fullPage:!!full,animations:'disabled'})
  await page.close()
 }))
}finally{await browser.close()}
