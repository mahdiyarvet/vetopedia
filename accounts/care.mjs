// Calendar days are ISO dates in Tehran. Only appointment instants use epoch milliseconds.
const iran=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'})
const halfHour=1800000
export function careService(db,{providers,text,invalid,fail}){
 const q=s=>db.prepare(s)
 db.exec(`
 CREATE TABLE IF NOT EXISTS passport(
 pet INTEGER PRIMARY KEY REFERENCES planner(id) ON DELETE CASCADE,
 birth TEXT NOT NULL, sex TEXT NOT NULL, breed TEXT NOT NULL, chip TEXT NOT NULL, version INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS history(
 id INTEGER PRIMARY KEY AUTOINCREMENT, pet INTEGER NOT NULL REFERENCES planner(id) ON DELETE CASCADE,
 kind TEXT NOT NULL, day TEXT NOT NULL, value TEXT NOT NULL, due TEXT NOT NULL, version INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS history_pet ON history(pet,day);
 CREATE TABLE IF NOT EXISTS visit(
 id INTEGER PRIMARY KEY AUTOINCREMENT, vet INTEGER NOT NULL REFERENCES member(id) ON DELETE CASCADE,
 time INTEGER NOT NULL, pet INTEGER REFERENCES planner(id) ON DELETE CASCADE,
 owner INTEGER REFERENCES member(id) ON DELETE CASCADE, status TEXT NOT NULL);
 CREATE UNIQUE INDEX IF NOT EXISTS vet_slot ON visit(vet,time) WHERE status IN ('open','pending','confirmed');
 CREATE UNIQUE INDEX IF NOT EXISTS owner_slot ON visit(owner,time) WHERE status IN ('pending','confirmed');
 CREATE INDEX IF NOT EXISTS visits_pet ON visit(pet);
 `)
 // Match only existing accounts, never a future registration or a self-selected role.
 const approved=new Map()
 for(const p of providers){
   if(!Number.isSafeInteger(p.id)||!q("SELECT 1 FROM member WHERE id=? AND username=? AND role='vet'").get(p.id,p.username))continue
   approved.set(p.id,text(p.label,2,140))
 }
 const conflict=()=>fail(409,'این مورد تغییر کرده یا زمان انتخابی پر شده است. فهرست را تازه کنید.')
 const denied=()=>fail(403,'دسترسی به این مورد ندارید.')
 function validDate(d){
   if(typeof d!=='string'||!/^(19|20)\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||new Date(d).toISOString().slice(0,10)!==d)invalid()
   return d
 }
 const num=x=>{if(!Number.isSafeInteger(x)||x<0)invalid();return x}
 const optional=(s,n)=>text(s??'',0,n)
 function available(vet){return approved.has(vet)&&!!q("SELECT 1 FROM member WHERE id=? AND role='vet'").get(vet)}
 function act(id,b){
   const {action}=b, now=Date.now(),today=iran.format(now)
   if(action==='read')return
   if(action==='offer'){
     if(!available(id))denied()
     const time=num(b.time)
     if(time%halfHour||time<=now||time>now+180*86400000)fail(400,'زمان باید در ۱۸۰ روز آینده و روی ساعت کامل یا نیم‌ساعت باشد.')
     if(q("SELECT COUNT(*) n FROM visit WHERE vet=? AND time>? AND status='open'").get(id,now).n>=150)fail(400,'حداکثر ۱۵۰ زمان باز مجاز است.')
     if(!q("INSERT OR IGNORE INTO visit(vet,time,status) VALUES(?,?,'open')").run(id,time).changes)conflict()
     return
   }
   if(['accept','reject','cancel','reserve'].includes(action)){
     const slot=q('SELECT * FROM visit WHERE id=?').get(num(b.visit))
     if(!slot||slot.time<=now||slot.status!==b.status)conflict()
     if(action==='reserve'){
       if(slot.status!=='open'||slot.vet===id||!available(slot.vet))conflict()
       if(!q("SELECT 1 FROM planner WHERE id=? AND kind='pet' AND member=?").get(num(b.pet),id))denied()
       if(q("SELECT count(*) n FROM visit WHERE owner=? AND time>? AND status='pending'").get(id,now).n>=5)fail(400,'پنج درخواست در انتظار دارید.')
       if(!q("UPDATE OR IGNORE visit SET owner=?,pet=?,status='pending' WHERE id=? AND status='open'").run(id,b.pet,slot.id).changes)conflict()
       return
     }
     if(action==='cancel'){
       if(slot.owner!==id&&slot.vet!==id)denied()
       if(!['pending','confirmed','open'].includes(slot.status))conflict()
     }else{
       if(slot.vet!==id||!available(id))denied()
       if(slot.status!=='pending')conflict()
     }
     q('UPDATE visit SET status=? WHERE id=?').run({accept:'confirmed',reject:'rejected',cancel:'cancelled'}[action],slot.id)
     return
   }
   const pet=num(b.pet)
   if(!q("SELECT 1 FROM planner WHERE id=? AND member=? AND kind='pet'").get(pet,id))denied()
   if(action==='identity'){
     const birth=b.birth?validDate(b.birth):''
     if(birth>today||!['unknown','female','male'].includes(b.sex))invalid()
     if((q('SELECT version FROM passport WHERE pet=?').get(pet)?.version??0)!==num(b.version))conflict()
     if(birth&&q('SELECT 1 FROM history WHERE pet=? AND day<?').get(pet,birth))fail(400,'تاریخ تولد بعد از یکی از سوابق ثبت‌شده است.')
     q('INSERT OR REPLACE INTO passport VALUES(?,?,?,?,?,?)').run(pet,birth,b.sex,optional(b.breed,48),optional(b.chip,40),b.version+1)
     return
   }
   if(action==='erase'){
     if(!q('DELETE FROM history WHERE id=? AND pet=? AND version=?').run(num(b.record),pet,num(b.version)).changes)conflict()
     return
   }
   if(action!=='record'||!['weight','vaccine'].includes(b.kind))invalid()
   const day=validDate(b.day)
   if(day>today||day<(q('SELECT birth FROM passport WHERE pet=?').get(pet)?.birth||''))fail(400,'تاریخ ثبت باید از تولد تا امروز باشد.')
   let value,due=''
   if(b.kind==='weight'){
     if(!Number.isSafeInteger(b.mg)||b.mg<1||b.mg>10000000000)fail(400,'وزن را با واحد درست و حداکثر دقت یک میلی‌گرم وارد کنید.')
     value=String(b.mg)
     if(q("SELECT 1 FROM history WHERE pet=? AND kind='weight' AND day=? AND id<>?").get(pet,day,num(b.record)))fail(409,'وزن این روز ثبت شده است. همان مورد را ویرایش کنید.')
   }else{
     value=text(b.value,1,80)
     due=b.due?validDate(b.due):''
     if(due&&due<=day)fail(400,'نوبت بعد باید پس از تاریخ تزریق باشد.')
   }
   if(num(b.record)){
     if(!q('UPDATE history SET day=?,value=?,due=?,version=version+1 WHERE id=? AND pet=? AND kind=? AND version=?').run(day,value,due,b.record,pet,b.kind,num(b.version)).changes)conflict()
   }else{
     if(q('SELECT count(*) n FROM history WHERE pet=?').get(pet).n>=1500)fail(400,'ظرفیت سوابق این حیوان تکمیل شده است.')
     q('INSERT INTO history(pet,kind,day,value,due,version) VALUES(?,?,?,?,?,1)').run(pet,b.kind,day,value,due)
   }
 }
 function run(id,b){
   act(id,b)
   const now=Date.now()
   const identities=q('SELECT a.* FROM passport a JOIN planner p ON p.id=a.pet WHERE p.member=?').all(id)
   const history=q('SELECT h.* FROM history h JOIN planner p ON p.id=h.pet WHERE p.member=? ORDER BY day DESC,h.id DESC').all(id)
   const visits=q(`SELECT v.id,v.vet,v.time,v.status,p.title,p.detail FROM visit v LEFT JOIN planner p ON p.id=v.pet
     WHERE (v.owner=? OR v.vet=? OR (v.status='open' AND v.time>?)) AND v.time>? ORDER BY v.time`).all(id,id,now,now-90*86400000)
     .filter(v=>v.status!=='open'||(v.time>now&&(v.vet===id||available(v.vet))))
     .map(({vet,...v})=>({...v,mine:vet===id,label:approved.get(vet)||'مرکز غیرفعال'}))
   return {identities,history,visits,provider:available(id)?approved.get(id):''}
 }
 function guard(id,pet){
   const row=pet?q("SELECT 1 FROM visit WHERE pet=? AND time>? AND status IN ('confirmed','pending')").get(pet,Date.now())
     :q("SELECT 1 FROM visit WHERE (owner=? OR vet=?) AND time>? AND status IN ('confirmed','pending','open')").get(id,id,Date.now())
   if(row)fail(409,'ابتدا نوبت‌های فعال را لغو کنید.')
 }
 return {run,guard}
}
