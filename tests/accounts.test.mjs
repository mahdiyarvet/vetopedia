import test from 'node:test'
import assert from 'node:assert/strict'
import {membersServer} from '../accounts/server.mjs'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
const origin='https://vetopedia.ir'
const password=randomUUID()
const form={name:'نمونه',username:'Sample_1',role:'owner',password}
async function fixture(t){
 const server=membersServer({file:':memory:',origin})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const base='http://127.0.0.1:'+server.address().port
 return async (path,body={},cookie='',status=200,site=origin)=>{
   const response=await fetch(base+'/'+path,{method:'POST',headers:{origin:site,'Content-Type':'application/json','X-Vetopedia':'1',cookie},body:JSON.stringify(body)})
   assert.equal(response.status,status,path)
   const result=await response.json()
   const header=response.headers.get('set-cookie')
   if(header)assert.match(header,/^__Host-vet_session=.*; Path=\/; HttpOnly; SameSite=Strict; Max-Age=\d+; Secure$/)
   return {...result,cookie:header?.split(';')[0]}
 }
}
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
