// Walks through the built site like a visitor: links, Back, old addresses, bookmarks, search, lost files.
// QA_BASE=http://127.0.0.1:4173/ node scripts/check-flows.mjs
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
const base=process.env.QA_BASE||'http://127.0.0.1:4173/'
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
const failed=[]
async function flow(name,run,options={}){
  const context=await browser.newContext({viewport:{width:1280,height:850},...options})
  const page=await context.newPage(),errors=[]
  page.setDefaultTimeout(9000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text().slice(0,300))})
  try{await run(page,context);assert.deepEqual(errors,[]);console.log('ok   '+name)}
  catch(e){failed.push(name);console.log('FAIL '+name+'\n     '+String(e.message).slice(0,500))}
  await context.close()
}
// The prepared page is visible a moment before its buttons work.
const interactive=page=>page.waitForFunction(()=>Object.keys(document.querySelector('main button')||{}).some(k=>k.startsWith('__react')))
const h1=(page,text)=>page.locator('h1',{hasText:text}).waitFor()
const path=page=>decodeURIComponent(new URL(page.url()).pathname+new URL(page.url()).search)
await Promise.all([
 flow('a click changes page without reloading, Back returns with the filter and the place',async page=>{
  await page.goto(base+'drugs/')
  await page.evaluate(()=>{window.same=true})
  await page.getByPlaceholder('نام فارسی، انگلیسی یا گروه دارویی').fill('ویتامین')
  await page.waitForFunction(()=>location.search.includes('q='))
  await page.evaluate(()=>scrollTo(0,500))
  const link=page.locator('.result a').nth(9),name=await link.locator('h3').textContent()
  await link.click();await h1(page,name)
  assert.equal(await page.evaluate(()=>scrollY),0)
  await page.goBack()
  await h1(page,'بانک داروها')
  assert.equal(await page.locator('.filter input').inputValue(),'ویتامین')
  await page.waitForFunction(()=>scrollY>300)
  assert.equal(await page.evaluate(()=>window.same),true)
 }),
 flow('addresses from before still open the right page',async page=>{
  await page.goto(base+'#/drug/Vitamin%20E%20%2B%20Selenium')
  await page.waitForURL('**/drug/vitamin-e-selenium/')
  await h1(page,'سلنیوم')
  await page.evaluate(()=>{location.hash='#/calc/dose'})
  await h1(page,'محاسبه دوز دارو')
  assert.equal(path(page),'/calc/dose/')
 }),
 flow('bookmarks kept from before are still there, and new ones stay',async(page,context)=>{
  await context.addInitScript(()=>{if(!localStorage.getItem('vetopedia.saved'))localStorage.setItem('vetopedia.saved','["drug/Enrofloxacin","article/reptile-uvb-lighting"]')})
  await page.goto(base+'saved/')
  await page.locator('.result').nth(1).waitFor()
  await page.goto(base+'drug/meloxicam/')
  await interactive(page)
  await page.getByRole('button',{name:/نشان کردن ملوکسیکام/}).click()
  await page.goto(base+'saved/')
  await page.locator('.result').nth(2).waitFor()
 }),
 ...[['cannot be reached',r=>r.abort()],['never answers',()=>{}]].map(([state,reply])=>
 flow('a visitor can bookmark while the account service '+state,async page=>{
  await page.route(url=>url.hostname.startsWith('members.'),reply)
  await page.goto(base+'drug/meloxicam/')
  await interactive(page)
  await page.getByRole('button',{name:/نشان کردن ملوکسیکام/}).click()
  await page.locator('.toast',{hasText:'اضافه شد'}).waitFor()
  await page.goto(base+'saved/')
  await page.locator('.result',{hasText:'ملوکسیکام'}).waitFor()
 })),
 flow('search from home, with a question nothing used to answer',async page=>{
  await page.goto(base)
  await page.getByRole('combobox').fill('نارسایی کلیه گربه')
  await page.locator('.suggest a',{hasText:'کلی'}).first().waitFor()
  await page.keyboard.press('Enter')
  await page.locator('.result h3',{hasText:'بیماری کلیوی سگ و گربه'}).waitFor()
  assert.ok(path(page).startsWith('/search/?q='))
  await page.reload()
  await page.locator('.result h3',{hasText:'بیماری کلیوی سگ و گربه'}).waitFor()
 }),
 flow('words inside the articles are found',async page=>{
  await page.goto(base+'search/?q='+encodeURIComponent('نفس نفس زدن طوطی'))
  await page.locator('.result h3',{hasText:'تنفس با دهان باز'}).waitFor()
 }),
 flow('an article stays readable when its file cannot be fetched',async page=>{
  await page.route('**/reading/*.json',r=>r.abort())
  await page.goto(base+'article/gi-stasis-rabbits-guinea-pigs/')
  await page.waitForTimeout(1200)
  assert.ok((await page.locator('.reader').innerText()).length>2000)
  await page.locator('.brand').first().click();await h1(page,'مرجع جامع')
 }),
 flow('without script: the text, the title and links are there',async page=>{
  await page.goto(base+'article/gi-stasis-rabbits-guinea-pigs/')
  assert.ok((await page.locator('.reader').innerText()).length>2000)
  await page.goto(base+'drug/meloxicam/')
  assert.equal(await page.title(),'ملوکسیکام (Meloxicam) | وتوپدیا')
  await page.locator('.crumb a',{hasText:'بانک داروها'}).click();await h1(page,'بانک داروها')
 },{javaScriptEnabled:false}),
 flow('dark mode holds from page to page',async page=>{
  await page.goto(base)
  await page.getByRole('button',{name:'حالت تیره'}).click()
  await page.goto(base+'drugs/')
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'dark')
  await page.getByRole('button',{name:'حالت روشن'}).waitFor()
 }),
 flow('files still open as files',async page=>{
  await page.goto(base+'guides/')
  await page.locator('.animal a').first().click()
  const pdf=await page.locator('a[href$=".pdf"]').first().getAttribute('href')
  const reply=await page.request.get(new URL(pdf,base).href)
  assert.equal(reply.status(),200);assert.match(reply.headers()['content-type'],/pdf/)
 }),
 flow('the VetRef page keeps working with its own links',async page=>{
  await page.goto(base+'vetref/')
  await page.locator('.crumb a',{hasText:'سامانه‌ها'}).click()
  await h1(page,'سامانه‌ها');assert.equal(path(page),'/systems/')
 })
])
await Promise.race([browser.close(),new Promise(r=>setTimeout(r,4000))])
console.log(failed.length?failed.length+' failed':'all fine')
process.exit(failed.length?1:0)
