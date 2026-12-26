import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const base=process.env.QA_BASE||'http://127.0.0.1:4186/'
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
await mkdir('test-results',{recursive:true})
try {
 const p=await browser.newPage({viewport:{width:1280,height:980}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.setDefaultTimeout(7500)
 await p.goto(base+'guide/cockatiel/',{waitUntil:'networkidle'})
 await p.locator('a[href^="/aftercare/?"]').click()
 await p.locator('.care-qr').waitFor()
 const link=p.locator('.care-qr a')
 assert.equal(await link.getAttribute('href'),'https://exoticsbymahdiyar.ir/downloads/care-guide-cockatiel.pdf')
 const requests=[]
 p.on('request',req=>requests.push(req.url()))
 await p.locator('.care-form input').nth(1).fill('نمونه آزمایشی')
 await p.locator('textarea').first().fill('خط اول\nخط دوم')
 assert.match(await p.locator('.care-sheet').innerText(),/خط دوم/)
 assert.equal(requests.length,0)
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('آزمایشی')),false)
 assert.ok(!decodeURI(p.url()).includes('آزمایشی'))
 await p.screenshot({path:'test-results/care.png'})
 await p.emulateMedia({media:'print'})
 assert.equal(await p.locator('.care-form').isVisible(),false)
 assert.equal(await p.locator('.care-qr svg').isVisible(),true)
 await p.pdf({format:'A4',path:'test-results/print.pdf'})
 await p.emulateMedia({media:'screen'})
 for(const width of [320,375,768,1024]){
   await p.setViewportSize({width,height:800})
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
 }
 await p.locator('.care-form select').selectOption('dog')
 assert.equal(await link.count(),0)
 await p.reload({waitUntil:'networkidle'})
 assert.equal(await p.locator('textarea').first().inputValue(),'')
 assert.deepEqual(errors,[])
 console.log('Aftercare tests passed')
}finally{await browser.close()}
