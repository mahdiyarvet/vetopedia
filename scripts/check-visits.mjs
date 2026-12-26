import {chromium} from 'playwright'
import {membersServer} from '../accounts/server.mjs'
import {startMembers} from './member-local.mjs'
import {mkdtemp,rm,rmdir,mkdir} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=await mkdtemp(join(tmpdir(),'vp-visits-'))
const file=join(dir,'visits.sqlite')
const origin='http://127.0.0.1:4192'
const password=randomUUID()
const seed=membersServer({file,origin})
seed.listen(0,'127.0.0.1')
await once(seed,'listening')
const providers=[]
try{
 for(const role of ['owner','vet']){
  const username='demo_'+role
  const response=await fetch('http://127.0.0.1:'+seed.address().port+'/register',{method:'POST',
    headers:{origin,'Content-Type':'application/json','X-Vetopedia':'1'},
    body:JSON.stringify({name:'کاربر آزمایشی',role,password,username})})
  const {user}=await response.json()
  if(role==='vet')providers.push({id:user.id,username,label:'مرکز آزمایشی وتوپدیا'})
 }
}finally{await new Promise(resolve=>seed.close(resolve))}
const site=await startMembers(true,{file,providers})
const b=await chromium.launch({channel:'chrome'})
try{
 await mkdir('test-results',{recursive:true})
 const pages=[]
 for(const role of ['vet','owner']){
  const p=await b.newPage({viewport:{width:role==='vet'?1366:375,height:840}})
  p.setDefaultTimeout(10000)
  await p.goto(origin+'/account/',{timeout:30000})
  await p.fill('[name=username]','demo_'+role)
  await p.fill('[name=password]',password)
  await p.click('.join .primary')
  await p.locator('.care-visits .vp-add:enabled').first().waitFor()
  pages.push(p)
 }
 const [vet,owner]=pages
 await vet.click('.care-provider button')
 const parts=new Intl.DateTimeFormat('en-US-u-ca-persian',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Tehran'}).formatToParts(Date.now()+48*3600000)
 for(const [field,caption] of [['year','سال'],['month','ماه'],['day','روز']])
  await vet.getByLabel(caption+' تاریخ پذیرش').selectOption(String(Number(parts.find(p=>p.type===field).value)))
 await vet.click('.care-modal .primary')
 await vet.locator('b[data-status=open]').waitFor()
 await owner.click('.vp-pets .vp-add')
 await owner.fill('[name=title]','پسته')
 await owner.selectOption('[name=detail]','guide/cockatiel')
 await owner.click('.vp-dialog .primary')
 await owner.locator('.care-pick').waitFor()
 await owner.getByText('دریافت نوبت',{exact:true}).click()
 await owner.click('.care-visits article .vp-add')
 await owner.click('.care-modal .primary')
 await owner.locator('b[data-status=pending]').waitFor()
 await vet.click('.care-visits .vp-head button')
 await vet.locator('b[data-status=pending]').waitFor()
 vet.on('dialog',d=>d.accept())
 await vet.click('.care-visits article .vp-add')
 await vet.locator('b[data-status=confirmed]').waitFor()
 await owner.click('.care-visits .vp-head button')
 await owner.locator('b[data-status=confirmed]').waitFor()
 assert.ok(await owner.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await owner.locator('.care-visits').screenshot({path:'test-results/member-booking.png'})
 owner.on('dialog',d=>d.accept())
 await owner.getByText('لغو',{exact:true}).click()
 await owner.locator('.care-visits article').waitFor({state:'detached'})
 await vet.click('.care-visits .vp-head button')
 await vet.getByText('تاریخچه',{exact:true}).click()
 await vet.locator('b[data-status=cancelled]').waitFor()
 console.log('Passed two-context availability, request, confirmation and cancellation.')
}finally{
 await b.close()
 await site.close()
 for(const suffix of ['','-wal','-shm'])await rm(file+suffix,{force:true})
 await rmdir(dir)
}
