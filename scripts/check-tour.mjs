import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const base=process.env.QA_BASE||'http://127.0.0.1:4186/'
const b=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
await mkdir('test-results',{recursive:true})
try{
 const p=await b.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.setDefaultTimeout(14000)
 await p.goto(base,{waitUntil:'networkidle',timeout:30000})
 for(const i of [1,2,3,0]){
   await p.locator('.preview-steps button').nth(i).click()
   assert.equal(await p.locator('.preview-frame').getAttribute('data-view'),String(i))
   await p.locator('.preview-frame').screenshot({path:'test-results/tour-'+i+'.png'})
 }
 await p.locator('.pocket button').click()
 const input=p.locator('dialog input')
 await input.fill('عروس هلندی')
 await p.locator('dialog [role=option]').first().waitFor()
 await p.screenshot({path:'test-results/instant.png'})
 await input.press('ArrowDown')
 await input.press('Enter')
 await p.waitForURL('**/guide/cockatiel/')
 await p.locator('.animal-panel').waitFor()
 assert.equal(await p.locator('dialog').isVisible(),false)
 await p.locator('a[href^="/aftercare/?"]').click()
 const care=p.locator('textarea').first()
 await care.fill('آزمون محلی')
 await p.keyboard.press('Control+k')
 await input.waitFor()
 await p.keyboard.press('Escape')
 await p.locator('dialog').waitFor({state:'hidden'})
 assert.equal(await care.inputValue(),'آزمون محلی')
 await care.blur()
 await p.locator('.pocket a[href="/vetref/"]').click()
 await p.locator('.vr-top .preview-tour').waitFor()
 assert.equal(await p.locator('.vr-top .primary').getAttribute('href'),'https://app.vetopedia.ir/download')
 await p.setViewportSize({width:1280,height:850})
 await p.locator('.search-action').click()
 await input.fill('ملوکسیکام')
 await input.press('Enter')
 await p.locator('.result').first().waitFor()
 assert.ok(await p.locator('.filters small').count())
 assert.deepEqual(errors,[])
 console.log('Passed product tour, quick search, keyboard, mobile navigation, draft preservation and search counts')
}finally{await b.close()}