import test from 'node:test'
import assert from 'node:assert/strict'
import {membersServer} from '../accounts/server.mjs'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {scryptSync} from 'node:crypto'
const origin='https://vetopedia.ir'
const password=randomUUID()
const form={name:'نمونه',username:'Sample_1',role:'owner',password}
async function fixture(t,file=':memory:',providers=[],proxy=false){
 const server=membersServer({file,origin,providers,proxy})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port
 const close=()=>new Promise(resolve=>server.close(resolve))
 t.after(async()=>{if(server.listening)await close()})
 const call=async (path,body={},cookie='',status=200,site=origin,ip='')=>{
   const response=await fetch(base+'/'+path,{method:'POST',headers:{origin:site,...(ip&&{'x-forwarded-for':ip}),'Content-Type':'application/json','X-Vetopedia':'1',cookie},body:JSON.stringify(body)})
   assert.equal(response.status,status,path)
   const result=await response.json()
   const headers=response.headers.getSetCookie()
   for(const header of headers)assert.match(header,/^__Host-vet_(session|device)=.*; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+; Secure$/)
   const named=name=>headers.find(x=>x.startsWith('__Host-vet_'+name+'='))?.split(';')[0]
   return {...result,cookie:named('session'),device:named('device')}
 }
 return Object.assign(call,{close})
}
test('care: private records, persistent approvals, competing bookings, confirmations and cancellations',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vp-care-'))
 const file=join(dir,'test.sqlite')
 try{
  await t.test('independent members',async t=>{
   let call=await fixture(t,file)
   const vet=await call('register',{...form,role:'vet',username:'doctor'})
   const a=await call('register',form)
   const b=await call('register',{...form,username:'second'})
   async function pet(person){
     const {user}=await call('planner',{member:person.user.id,kind:'pet',title:'پسته',detail:'guide/cockatiel',action:'add'},person.cookie)
     return user.entries[0].id
   }
   const p=await pet(a),other=await pet(b)
   const care=(person,action,fields={},status=200)=>call('care',{action,member:person.user.id,...fields},person.cookie,status)
   const offer={time:(Math.ceil(Date.now()/1800000)+12)*1800000}
   await care(vet,'offer',offer,403)
   const card={pet:p,version:0,birth:'2022-01-03',sex:'female',breed:'نمونه',chip:'private'}
   await care(a,'identity',card)
   await care(a,'identity',card,409)
   await care(b,'identity',card,403)
   const weight={pet:p,record:0,kind:'weight',day:'2023-02-01',mg:132500}
   const w=(await care(a,'record',weight)).care.history[0]
   await care(a,'record',weight,409)
   await care(a,'record',{...weight,record:w.id,version:1,mg:130000})
   await care(a,'record',{...weight,day:'2023-02-29'},400)
   const vaccine={pet:p,record:0,kind:'vaccine',day:'2024-06-02',due:'2025-01-01',value:'test'}
   await care(a,'record',{...vaccine,due:vaccine.day},400)
   await care(a,'record',vaccine)
   await call.close()
   call=await fixture(t,file,[{id:vet.user.id,username:'doctor',label:'مرکز آزمایشی'}])
   const saved=(await care(a,'read')).care
   assert.equal(saved.history.length,2)
   assert.equal(saved.identities[0].chip,'private')
   assert.deepEqual((await care(b,'read')).care.history,[])
   await care(b,'erase',{record:w.id,pet:other,version:2},409)
   await care(vet,'offer',offer)
   await care(vet,'offer',offer,409)
   const slot=(await care(a,'read')).care.visits[0]
   const reserve={visit:slot.id,status:'open',pet:p}
   await care(b,'reserve',reserve,403)
   await care(a,'reserve',reserve)
   await care(b,'reserve',{...reserve,pet:other},409)
   assert.deepEqual((await care(b,'read')).care.visits,[])
   const pending={visit:slot.id,status:'pending'}
   await care(a,'accept',pending,403)
   await care(b,'cancel',pending,403)
   const result=(await care(vet,'accept',pending)).care
   assert.deepEqual(result.history,[])
   assert.ok(!JSON.stringify(result).includes('private'))
   assert.equal((await care(a,'read')).care.visits[0].status,'confirmed')
   const remove={action:'remove',member:a.user.id,entry:p,revision:1,kind:'pet'}
   await call('planner',remove,a.cookie,409)
   await care(a,'cancel',{...pending,status:'confirmed'})
   await care(vet,'offer',offer)
   const slot2=(await care(a,'read')).care.visits.find(x=>x.status==='open')
   await care(a,'reserve',{...reserve,visit:slot2.id})
   await care(vet,'reject',{visit:slot2.id,status:'pending'})
   await care(a,'erase',{record:w.id,pet:p,version:2})
   await call('planner',remove,a.cookie)
   assert.deepEqual((await care(a,'read')).care.history,[])
  })
 }finally{
   for(const suffix of ['','-wal','-shm'])rmSync(file+suffix,{force:true})
   rmdirSync(dir)
 }
})
test('accounts: registration, isolation, password change, recovery, deletion',async t=>{
 const call=await fixture(t)
 const a=await call('register',form)
 assert.ok(a.code)
 assert.equal(a.user.username,'sample_1')
 assert.deepEqual(Object.keys(a.user).sort(),['created','entries','id','name','role','saved','username'])
 const member=a.user.id
 await call('register',form,'',409)
 await call('login',{...form,password:'incorrect'},'',403)
 const b=await call('register',{...form,username:'دکتر۲',role:'vet'})
 await call('profile',{...form,member},b.cookie,401)
 await call('bookmark',{member,item:'guide/cockatiel',on:true},a.cookie)
 assert.deepEqual((await call('session',{},b.cookie)).user.saved,[])
 const second=await call('login',form)
 assert.deepEqual(second.user.saved,['guide/cockatiel'])
 const rotated=await call('password',{member,password,next:randomUUID()},a.cookie)
 assert.equal((await call('session',{},second.cookie)).user,null)
 await call('reset',{username:form.username,code:a.code,next:password},'',403)
 const recovered=await call('reset',{username:form.username,code:rotated.code,next:password})
 assert.equal((await call('session',{},rotated.cookie)).user,null)
 await call('reset',{username:form.username,code:rotated.code,next:password},'',403)
 await call('delete',{member,password},recovered.cookie)
 assert.equal((await call('session',{},recovered.cookie)).user,null)
 await call('login',form,'',403)
 assert.equal((await call('session',{},b.cookie)).user.id,b.user.id)
})
test('planner: independent accounts, dates, competing edits and removal',async t=>{
 const call=await fixture(t)
 const a=await call('register',form)
 const b=await call('register',{...form,username:'second'})
 const data={member:a.user.id,kind:'task',title:'ویزیت',detail:'2028-02-29',action:'add'}
 await call('planner',{...data,detail:'2027-02-29'},a.cookie,400)
 await call('planner',{...data,kind:'pet',detail:'../../etc'},a.cookie,400)
 const {user}=await call('planner',data,a.cookie)
 const edit={...data,entry:user.entries[0].id,revision:1,action:'edit',title:'پیگیری'}
 await call('planner',edit,b.cookie,401)
 await call('planner',{...edit,member:b.user.id},b.cookie,409)
 assert.deepEqual((await call('session',{},b.cookie)).user.entries,[])
 assert.equal((await call('planner',edit,a.cookie)).user.entries[0].title,edit.title)
 await call('planner',edit,a.cookie,409)
 assert.equal((await call('planner',{...edit,revision:2,action:'toggle'},a.cookie)).user.entries[0].done,1)
 assert.deepEqual((await call('planner',{...edit,revision:3,action:'remove'},a.cookie)).user.entries,[])
})
test('accounts: rejects unauthorized writes, invalid profiles and untrusted origins',async t=>{
 const call=await fixture(t)
 await call('register',form,'',403,'https://different.example')
 await call('profile',{member:1},'',401)
 await call('register',{...form,role:'admin'},'',400)
 await call('register',{...form,password:'short'},'',400)
 const {user,cookie}=await call('register',form)
 await call('bookmark',{member:user.id,item:'<invalid>',on:true},cookie,400)
 await call('logout',{},cookie)
 assert.equal((await call('session',{},cookie)).user,null)
})
test('sign-in: a stranger guessing passwords cannot shut a member out',async t=>{
 const call=await fixture(t)
 const a=await call('register',form)
 const b=await call('register',{...form,username:'second'})
 assert.ok(a.device)
 const guess={...form,password:'incorrect'}
 for(let i=0;i<15;i++)await call('login',guess,'',403)
 await call('login',guess,'',429)
 await call('login',form,b.device,429) // another member's browser gets no way around the limit
 await call('login',form,'__Host-vet_device=forged',429)
 const back=await call('login',form,a.device)
 assert.equal(back.user.id,a.user.id)
 await call('recovery',{member:a.user.id,password},back.cookie)
 for(let i=0;i<15;i++)await call('login',guess,a.device,403)
 await call('login',form,a.device,429) // a familiar browser is limited too
})
test('sign-in: the recovery code still works while guesses are being refused',async t=>{
 const call=await fixture(t)
 const a=await call('register',form)
 for(let i=0;i<15;i++)await call('login',{...form,password:'incorrect'},'',403)
 const fresh=await call('reset',{username:form.username,code:a.code,next:password})
 await call('login',form,a.device,429) // browsers known before the reset are forgotten
 await call('login',form,fresh.device)
})
test('sign-in: right passwords do not use up the allowance, within reason',async t=>{
 const call=await fixture(t)
 await call('register',form)
 for(const count of [8,8,8,5])await Promise.all(Array.from({length:count},()=>call('login',form)))
 await call('login',form,'',429)
})
test('sign-in: people arriving together wait their turn',async t=>{
 const call=await fixture(t)
 const names=['ali','sara','reza','mina','omid','neda']
 const all=await Promise.all(names.map(username=>call('register',{...form,username})))
 assert.equal(new Set(all.map(x=>x.user.id)).size,6)
 await Promise.all(names.map(username=>call('login',{...form,username})))
})
test('sign-in: a crowd is told at once that the service is busy, and nobody is charged for it',async t=>{
 const call=await fixture(t)
 await call('register',form)
 const all=await Promise.allSettled(Array.from({length:12},()=>call('login',form)))
 const refused=all.filter(x=>x.status==='rejected')
 assert.equal(refused.length,4)
 for(const x of refused)assert.equal(x.reason.actual,503)
 for(let i=0;i<2;i++)await call('login',form)
})
test('sign-up: many people behind one unknown address, few from one known address',async t=>{
 const join=(call,i,status,ip)=>call('register',{...form,username:'member'+i},'',status,origin,ip)
 await t.test('address unknown',async t=>{
  const call=await fixture(t)
  for(const start of [0,7])await Promise.all(Array.from({length:7},(_,i)=>join(call,start+i,200)))
 })
 await t.test('address known',async t=>{
  const call=await fixture(t,':memory:',[],true)
  for(const start of [0,5,10,15])await Promise.all(Array.from({length:5},(_,i)=>join(call,start+i,200,'9.9.9.9, 192.0.2.1')))
  await join(call,20,429,'8.8.8.8, 192.0.2.1')
  await join(call,21,200,'192.0.2.2')
 })
})
test('accounts made with the older password format still open, and move to the new one',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'vp-old-')),file=join(dir,'test.sqlite')
 const stored=()=>{const db=new DatabaseSync(file);const row=db.prepare('SELECT salt,secret FROM member').get();db.close();return row}
 try{
  await t.test('older account',async t=>{
   let call=await fixture(t,file)
   const a=await call('register',form)
   assert.match(stored().salt,/^argon2id:/)
   await call.close()
   const db=new DatabaseSync(file),salt='older-salt'
   db.prepare('UPDATE member SET salt=?,secret=?').run(salt,scryptSync(password,salt,64,{N:65536,r:8,p:2,maxmem:96*1024*1024}))
   db.close()
   call=await fixture(t,file)
   await call('login',{...form,password:'incorrect'},'',403)
   assert.equal(stored().salt,salt)
   await call('login',form)
   assert.match(stored().salt,/^argon2id:/)
   assert.equal((await call('session',{},a.cookie)).user.id,a.user.id) // other devices stay signed in
   await call('login',{...form,password:'incorrect'},'',403)
   await call('login',form)
   await call.close()
  })
 }finally{
  for(const suffix of ['','-wal','-shm'])rmSync(file+suffix,{force:true})
  rmdirSync(dir)
 }
})
