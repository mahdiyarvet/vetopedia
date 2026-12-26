import test from 'node:test'
import assert from 'node:assert/strict'
import {membersServer} from '../accounts/server.mjs'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {mkdtempSync,rmSync,rmdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
const origin='https://vetopedia.ir'
const password=randomUUID()
const form={name:'نمونه',username:'Sample_1',role:'owner',password}
async function fixture(t,file=':memory:',providers=[]){
 const server=membersServer({file,origin,providers})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const base='http://127.0.0.1:'+server.address().port
 const close=()=>new Promise(resolve=>server.close(resolve))
 t.after(async()=>{if(server.listening)await close()})
 const call=async (path,body={},cookie='',status=200,site=origin)=>{
   const response=await fetch(base+'/'+path,{method:'POST',headers:{origin:site,'Content-Type':'application/json','X-Vetopedia':'1',cookie},body:JSON.stringify(body)})
   assert.equal(response.status,status,path)
   const result=await response.json()
   const header=response.headers.get('set-cookie')
   if(header)assert.match(header,/^__Host-vet_session=.*; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+; Secure$/)
   return {...result,cookie:header?.split(';')[0]}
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
