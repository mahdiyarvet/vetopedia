import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {articles,at,catalogue,glossary,lookup,modernId,modernURL} from '../src/catalog.ts'
import {find,packBodies,useBodyWords} from '../src/search.ts'

const bodies=JSON.parse(JSON.stringify(packBodies(articles.map(a=>[a.id,JSON.parse(readFileSync(new URL('../public/reading/'+a.id.slice(8)+'.json',import.meta.url),'utf8')).markdown]))))
useBodyWords(bodies)
const top=(q,n=3)=>find(q).items.slice(0,n).map(x=>x.id)

test('every entry keeps a distinct id and address',()=>{
  assert.equal(lookup.size,catalogue.length)
  for(const x of glossary)assert.match(x.id,/^drug\/[a-z0-9]+(-[a-z0-9]+)*$/)
})
test('old links and saved ids still lead to the same page',()=>{
  assert.equal(modernId('drug/Vitamin%20E%20%2B%20Selenium'),'drug/vitamin-e-selenium')
  assert.equal(modernId('article/x'),'article/x')
  assert.equal(modernURL('#/'),'/')
  assert.equal(modernURL('#/drugs?group=الف'),'/drugs/?group=الف')
  assert.equal(modernURL('#/drug/Dextrose%205%25'),'/drug/dextrose-5/')
  for(const x of glossary)assert.ok(lookup.has(modernId('drug/'+encodeURIComponent(x.subtitle))),x.subtitle)
  assert.equal(at(''),'/')
})
test('names lead straight to their own page, in either script',()=>{
  assert.equal(top('ملوکسیکام')[0],'drug/meloxicam')
  assert.equal(top('meloxicam')[0],'drug/meloxicam')
  assert.equal(top('كتوپروفن')[0],'drug/ketoprofen')
  assert.equal(top('سگ')[0],'species/dog')
  assert.equal(top('cat')[0],'species/cat')
  assert.equal(top('کاکاتیل')[0],'guide/cockatiel')
})
test('unfinished and misspelt names are understood',()=>{
  assert.ok(top('ملوکس').includes('drug/meloxicam'))
  assert.ok(top('enroflo').includes('drug/enrofloxacin'))
  assert.ok(top('انروفلوکساسن').includes('drug/enrofloxacin'))
  assert.ok(top('آموکسیسیلین').includes('drug/amoxicillin'))
})
test('questions that used to find nothing or the wrong thing',()=>{
  const kidney=find('نارسایی کلیه گربه')
  assert.equal(kidney.near,false)
  assert.ok(kidney.items.slice(0,2).every(x=>['reference/ckd','reference/renal'].includes(x.id)))
  assert.equal(top('پاروو')[0],'reference/parvo')
  const breath=find('نفس نفس زدن طوطی')
  assert.ok(breath.items.length>0)
  assert.equal(breath.items[0].category,'پرندگان')
})
test('word order does not matter',()=>{
  assert.deepEqual(top('اسهال خرگوش',1),top('خرگوش اسهال',1))
  assert.equal(top('اسهال خرگوش')[0],'article/rabbit-diarrhea-causes')
})
test('a short word is not found inside an unrelated longer one',()=>{
  assert.ok(!find('سرم').items.some(x=>x.id==='article/budgerigar-winter-temperature'&&find('سرم').items.indexOf(x)<5))
  assert.equal(top('مایع درمانی')[0],top('مایع‌درمانی')[0])
})
test('the way people talk',()=>{
  const {items}=find('خرگوشم غذا نمی‌خوره')
  assert.ok(items.slice(0,5).some(x=>/خرگوش/.test(x.title)))
  assert.match(find('مار غذا نمیخوره').items[0].title,/^مار غذا نمی‌خورد/)
})
test('nonsense finds nothing, and an empty question lists everything',()=>{
  assert.equal(find('zzzzqq').items.length,0)
  assert.equal(find('  ').items.length,catalogue.length)
})
test('titles alone still work before the article words arrive',()=>{
  useBodyWords(undefined)
  assert.equal(top('ملوکسیکام')[0],'drug/meloxicam')
  useBodyWords(bodies)
})
