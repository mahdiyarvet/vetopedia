import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {scrypt,argon2,randomBytes,createHash,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {pathToFileURL} from 'node:url'
import {homedir} from 'node:os'
import {careService} from './care.mjs'

const derive=promisify(scrypt)
const deriveArgon=promisify(argon2)
const random=()=>randomBytes(32).toString('base64url')
const digest=s=>createHash('sha256').update(s).digest('hex')
const recovery=()=>randomBytes(20).toString('hex').match(/.{5}/g).join('-')
const keyHash=code=>digest(String(code||'').replace(/[\s-]/g,'').toLowerCase())
const day=86400000
function fail(status,message){throw Object.assign(new Error(message),{status})}
const invalid=()=>fail(400,'اطلاعات واردشده معتبر نیست.')
const unauthorized=()=>fail(401,'دوباره وارد حساب شوید.')
const slow=()=>fail(429,'تعداد تلاش‌ها زیاد است. چند دقیقهٔ دیگر دوباره امتحان کنید.')
const crowded=()=>fail(503,'سرویس شلوغ است. چند لحظهٔ دیگر دوباره امتحان کنید.')
const wrong=()=>fail(403,'نام کاربری یا اطلاعات ورود درست نیست.')
function text(value,min,max){
 if(typeof value!=='string')invalid()
 const v=value.trim().normalize('NFC')
 if(v.length<min||v.length>max||/[\p{Cc}\u202a-\u202e\u2066-\u2069<>]/u.test(v))invalid()
 return v
}
function username(raw){
 const value=text(raw,3,32).toLowerCase().replace(/ك/g,'ک').replace(/ي/g,'ی').replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
 if(!/^[a-zآ-غف-قیگچپژک][a-zآ-غف-قیگچپژک0-9_]{2,31}$/.test(value))fail(400,'نام کاربری باید با حرف شروع شود و فقط حروف فارسی یا انگلیسی، عدد و زیرخط داشته باشد.')
 return value
}
function profile(body){
 const name=text(body.name,2,60)
 if(!['owner','vet'].includes(body.role))invalid()
 return {name,role:body.role}
}
function password(value){
 if(typeof value!=='string'||value.trim().length<12||value.length>128)fail(400,'رمز عبور باید بین ۱۲ تا ۱۲۸ نویسه باشد.')
 return value
}
// Argon2id with the settings OWASP recommends (19 MiB, 2 passes): the older scrypt took about seven seconds on the small server.
// Accounts made before keep their scrypt salt until the member next signs in.
const modern='argon2id:'
const newSalt=()=>modern+random()
async function hash(value,salt){
 if(salt.startsWith(modern))return deriveArgon('argon2id',{message:value,nonce:Buffer.from(salt),parallelism:1,tagLength:64,memory:19456,passes:2})
 return derive(value,salt,64,{N:65536,r:8,p:2,maxmem:96*1024*1024})
}
function validateItem(value){
 if(typeof value!=='string'||!/^[a-z0-9][a-z0-9_/-]{0,160}$/i.test(value))invalid()
 return value
}
async function input(req){
 let raw='',size=0
 req.setEncoding('utf8')
 for await(const part of req){size+=Buffer.byteLength(part);if(size>16384)fail(413,'درخواست بیش از حد بزرگ است.');raw+=part}
 try{const data=JSON.parse(raw);if(data&&typeof data==='object'&&!Array.isArray(data))return data}catch{}
 invalid()
}

export function membersServer({file,origin,proxy=false,providers=[]}){
 const local=/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)
 if(!local&&(!origin.startsWith('https://')||new URL(origin).origin!==origin))throw Error('Set SITE_ORIGIN to the exact HTTPS website origin')
 if(file!==':memory:')mkdirSync(dirname(file),{recursive:true,mode:0o700})
 const db=new DatabaseSync(file)
 db.exec(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=4000;
 CREATE TABLE IF NOT EXISTS member(
 id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('owner','vet')), salt TEXT NOT NULL, secret BLOB NOT NULL,
 recovery TEXT NOT NULL, created INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS session(
 hash TEXT PRIMARY KEY, member INTEGER NOT NULL REFERENCES member ON DELETE CASCADE,
 expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS sessions_member ON session(member);
 CREATE TABLE IF NOT EXISTS device(
 hash TEXT PRIMARY KEY, member INTEGER NOT NULL REFERENCES member ON DELETE CASCADE,
 expires INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS devices_member ON device(member);
 CREATE TABLE IF NOT EXISTS planner(
 id INTEGER PRIMARY KEY AUTOINCREMENT, member INTEGER NOT NULL REFERENCES member ON DELETE CASCADE,
 kind TEXT NOT NULL, title TEXT NOT NULL, detail TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0,
 revision INTEGER NOT NULL DEFAULT 1);
 CREATE INDEX IF NOT EXISTS planner_member ON planner(member);
 CREATE TABLE IF NOT EXISTS saved(
 member INTEGER NOT NULL REFERENCES member ON DELETE CASCADE, item TEXT NOT NULL,
 created INTEGER NOT NULL, PRIMARY KEY(member,item));
 `)
 const query=sql=>db.prepare(sql)
 const care=careService(db,{providers,text,invalid,fail})
 const cookie=local?'vet_session':'__Host-vet_session'
 // Marks a browser that has signed in before. It opens nothing by itself, but strangers guessing a password cannot use up its attempts.
 const deviceCookie=local?'vet_device':'__Host-vet_device'
 // Without a trusted proxy every visitor may arrive from the same address, so these limits then cover the whole site.
 const allowed=proxy||local?{ip:60,join:20}:{ip:600,join:60}
 const attempts=new Map()
 const queue=[]
 let jobs=0
 // Password hashing is heavy: two at a time, the next ones wait their turn.
 // The queue stays short because the page gives up after 15 seconds.
 async function turn(){
   if(jobs<2){jobs++;return}
   if(queue.length>=6)crowded()
   await new Promise(resolve=>queue.push(resolve))
 }
 function release(){
   const next=queue.shift()
   if(next)next()
   else jobs--
 }
 function limit(key,max){
   const now=Date.now()
   const count=attempts.get(key)
   if(count&&count.until>now){if(count.n>=max)slow();count.n++;return}
   if(attempts.size>=10000)slow()
   attempts.set(key,{until:now+10*60000,n:1})
 }
 function refund(key){
   const count=attempts.get(key)
   if(count&&count.n>0)count.n--
 }
 const clean=()=>{
   for(const [k,v] of attempts)if(v.until<Date.now())attempts.delete(k)
   for(const table of ['session','device'])query('DELETE FROM '+table+' WHERE expires<=?').run(Date.now())
 }
 clean()
 const timer=setInterval(clean,60000).unref()
 function snapshot(id){
   const user=query('SELECT id,username,name,role,created FROM member WHERE id=?').get(id)
   if(!user)unauthorized()
   const saved=query('SELECT item FROM saved WHERE member=? ORDER BY created DESC').all(id).map(row=>row.item)
   const entries=query('SELECT id,kind,title,detail,done,revision FROM planner WHERE member=? ORDER BY id DESC').all(id)
   return {user:{...user,saved,entries}}
 }
 function readToken(req,name){
   return digest((req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(name+'='))?.slice(name.length+1)||'')
 }
 const sessionToken=req=>readToken(req,cookie)
 function device(req,id){
   return query('SELECT hash FROM device WHERE hash=? AND member=? AND expires>?').get(readToken(req,deviceCookie),id??0,Date.now())?.hash
 }
 function active(req){
   return query('SELECT member FROM session WHERE hash=? AND expires>?').get(sessionToken(req),Date.now())?.member
 }
 function transaction(fn){
   db.exec('BEGIN IMMEDIATE')
   try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
 }
 function setCookie(res,token,name=cookie,days=14){
   res.appendHeader('Set-Cookie',name+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+(token?days*86400:0)+(local?'':'; Secure'))
 }
 function login(req,res,id){
   const token=random()
   query('DELETE FROM session WHERE hash=?').run(sessionToken(req))
   query('INSERT INTO session VALUES(?,?,?)').run(digest(token),id,Date.now()+14*day)
   query('DELETE FROM session WHERE member=? AND hash NOT IN (SELECT hash FROM session WHERE member=? ORDER BY expires DESC,rowid DESC LIMIT 10)').run(id,id)
   setCookie(res,token)
   if(!device(req,id)){
     const mark=random()
     query('INSERT INTO device VALUES(?,?,?)').run(digest(mark),id,Date.now()+365*day)
     query('DELETE FROM device WHERE member=? AND hash NOT IN (SELECT hash FROM device WHERE member=? ORDER BY expires DESC,rowid DESC LIMIT 10)').run(id,id)
     setCookie(res,mark,deviceCookie,365)
   }
   return snapshot(id)
 }
 async function processRequest(req,res){
   const route=req.url
   if(route==='/health'&&req.method==='GET')return {ok:true}
   if(req.headers.origin!==origin)fail(403,'مبدأ نامعتبر است.')
   res.setHeader('Access-Control-Allow-Origin',origin)
   res.setHeader('Access-Control-Allow-Credentials','true')
   res.setHeader('Vary','Origin')
   if(req.method==='OPTIONS'){
     res.setHeader('Access-Control-Allow-Headers','Content-Type, X-Vetopedia')
     res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
     res.setHeader('Access-Control-Max-Age','600')
     return {}
   }
   if(req.method!=='POST'||req.headers['x-vetopedia']!=='1'||req.headers['content-type']!=='application/json')invalid()
   const body=await input(req)
   const id=active(req)
   if(route==='/session')return id?snapshot(id):{user:null}
   if(route==='/logout'){
     query('DELETE FROM session WHERE hash=?').run(sessionToken(req))
     setCookie(res,'')
     return {user:null}
   }
   if(route==='/care'){
     if(!id||body.member!==id)unauthorized()
     limit('care:'+id,300)
     return transaction(()=>({...snapshot(id),care:care.run(id,body)}))
   }
   if(route==='/planner'){
     if(!id||body.member!==id)unauthorized()
     const {kind,entry,revision,action}=body
     if(!['pet','task'].includes(kind))invalid()
     const params=[entry,revision,kind,id]
     if(action!=='add'&&(!Number.isSafeInteger(entry)||!Number.isSafeInteger(revision)))invalid()
     if(kind==='pet'&&action!=='add'&&query("SELECT 1 FROM planner WHERE id=? AND member=? AND kind='pet'").get(entry,id))care.guard(id,entry)
     let result
     if(action==='remove')result=query('DELETE FROM planner WHERE id=? AND revision=? AND kind=? AND member=?').run(...params)
     else if(action==='toggle'&&kind==='task')result=query('UPDATE planner SET done=1-done,revision=revision+1 WHERE id=? AND revision=? AND kind=? AND member=?').run(...params)
     else if(action==='add'||action==='edit'){
       const title=text(body.title,1,kind==='task'?90:32)
       const detail=text(body.detail,1,80)
       if(kind==='task'){
         if(!/^20\d\d-\d\d-\d\d$/.test(detail)||!Number.isFinite(Date.parse(detail))||new Date(detail).toISOString().slice(0,10)!==detail)invalid()
       }else if(!/^(species|guide)\/[a-z0-9-]+$/.test(detail))invalid()
       if(action==='add'){
         if(query('SELECT count(*) n FROM planner WHERE member=? AND kind=?').get(id,kind).n>=(kind==='pet'?30:300))fail(400,'ظرفیت این فهرست تکمیل شده است.')
         result=query('INSERT INTO planner(member,kind,title,detail) VALUES(?,?,?,?)').run(id,kind,title,detail)
       }else result=query('UPDATE planner SET title=?,detail=?,revision=revision+1 WHERE id=? AND revision=? AND kind=? AND member=?').run(title,detail,...params)
     }else invalid()
     if(!result.changes)fail(409,'این مورد تغییر کرده است. صفحه را تازه کنید.')
     return snapshot(id)
   }
   if(route==='/bookmark'||route==='/profile'){
     if(!id||body.member!==id)unauthorized()
     if(route==='/profile'){
       const {name,role}=profile(body)
       if(query('SELECT role FROM member WHERE id=?').get(id).role!==role)care.guard(id)
       query('UPDATE member SET name=?,role=? WHERE id=?').run(name,role,id)
     }else{
       const item=validateItem(body.item)
       if(typeof body.on!=='boolean')invalid()
       if(body.on){
         if(query('SELECT count(*) n FROM saved WHERE member=?').get(id).n>=1500)fail(400,'ظرفیت نشانک‌ها تکمیل شده است.')
         query('INSERT OR IGNORE INTO saved VALUES(?,?,?)').run(id,item,Date.now())
       }else query('DELETE FROM saved WHERE member=? AND item=?').run(id,item)
     }
     return snapshot(id)
   }
   const owner=['/password','/recovery','/delete'].includes(route)
   if(!owner&&!['/register','/login','/reset'].includes(route))fail(404,'مسیر پیدا نشد.')
   if(owner&&(!id||body.member!==id))unauthorized()
   const ip=proxy&&req.headers['x-forwarded-for']?.split(',').at(-1).trim()||req.socket.remoteAddress
   const handle=owner?query('SELECT username FROM member WHERE id=?').get(id).username:username(body.username)
   // Each group of attempts has its own allowance, and only failed ones count in the end.
   const familiar=route==='/login'&&device(req,query('SELECT id FROM member WHERE username=?').get(handle)?.id)
   const key=owner?'member:'+id:familiar?'device:'+familiar:route==='/login'?'user:'+handle:null
   const address=owner||familiar?null:'ip:'+ip
   if(address)limit(address,allowed.ip)
   if(key)limit(key,15)
   if(route==='/register')limit('new:'+ip,allowed.join)
   // Successful ones have their own ceiling, which only someone with the right password can reach.
   const done='done:'+handle
   if(attempts.get(done)?.n>=30&&attempts.get(done).until>Date.now())slow()
   const giveBack=()=>{for(const k of [address,key])if(k)refund(k)}
   const succeed=()=>{giveBack();limit(done,Infinity)}
   try{await turn()}catch(e){giveBack();throw e}
   try{
     if(res.destroyed)crowded()
     if(route==='/register'){
       const {name,role}=profile(body)
       const salt=newSalt(),code=recovery()
       const secret=await hash(password(body.password),salt)
       const joined=transaction(()=>{
         const result=query('INSERT OR IGNORE INTO member(username,name,role,salt,secret,recovery,created) VALUES(?,?,?,?,?,?,?)').run(handle,name,role,salt,secret,keyHash(code),Date.now())
         if(!result.changes)fail(409,'این نام کاربری در دسترس نیست. نام دیگری انتخاب کنید.')
         return {...login(req,res,result.lastInsertRowid),code}
       })
       succeed()
       return joined
     }
     const user=query('SELECT * FROM member WHERE username=?').get(handle)
     if(route==='/reset'){
       if(!user||keyHash(body.code)!==user.recovery)fail(403,'نام کاربری یا کد بازیابی درست نیست.')
     }else{
       if(typeof body.password!=='string'||body.password.length>128)wrong()
       const test=await hash(body.password,user?.salt||newSalt())
       if(!user||!timingSafeEqual(test,user.secret))wrong()
     }
     const salt=newSalt()
     const changed=['/reset','/password'].includes(route)
     const upgrade=route==='/login'&&!user.salt.startsWith(modern)
     const secret=changed?await hash(password(body.next),salt):upgrade?await hash(body.password,salt):null
     const reply=transaction(()=>{
       const fresh=query('SELECT salt,recovery FROM member WHERE id=?').get(user.id)
       if(!fresh||fresh.salt!==user.salt||fresh.recovery!==user.recovery||(owner&&active(req)!==id))unauthorized()
       if(secret)query('UPDATE member SET salt=?,secret=? WHERE id=?').run(salt,secret,user.id)
       if(route==='/login')return login(req,res,user.id)
       if(route==='/delete'){
         care.guard(id)
         query('DELETE FROM member WHERE id=?').run(id)
         setCookie(res,'')
         setCookie(res,'',deviceCookie)
         return {user:null}
       }
       const code=recovery()
       query('UPDATE member SET recovery=? WHERE id=?').run(keyHash(code),user.id)
       query('DELETE FROM session WHERE member=?').run(user.id)
       if(changed)query('DELETE FROM device WHERE member=?').run(user.id)
       return {...login(req,res,user.id),code}
     })
     succeed()
     return reply
   }finally{release()}
 }
 const server=createServer({requestTimeout:15000,headersTimeout:10000},async(req,res)=>{
   res.setHeader('Content-Type','application/json; charset=utf-8')
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   try{res.end(JSON.stringify(await processRequest(req,res)))}
   catch(err){
     res.statusCode=err.status||500
     if(!err.status)console.error('Account service failure',err.code)
     res.end(JSON.stringify({error:err.status?err.message:'عملیات انجام نشد. دوباره تلاش کنید.'}))
   }
 })
 server.on('close',()=>{clearInterval(timer);db.close()})
 return server
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 process.umask(0o077)
 const origin=process.env.SITE_ORIGIN||'http://127.0.0.1:4186'
 const file=process.env.MEMBERS_DB||resolve(homedir(),'.vetopedia','accounts.sqlite')
 const host=origin.startsWith('https:')?'0.0.0.0':'127.0.0.1'
 membersServer({origin,file,providers:JSON.parse(process.env.VET_PROVIDERS||'[]'),proxy:process.env.TRUST_ONE_PROXY==='1'}).listen(Number(process.env.PORT||8790),host,()=>console.log('Member service ready for '+origin))
}
