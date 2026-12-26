import {useContext,useEffect,useRef,useState,type FormEvent} from 'react'
import {CalendarCheck,IdCard,PawPrint,Pencil,Plus,RefreshCw,Scale,Syringe,Trash2,X} from 'lucide-react'
import {Member,type CareData,type Entry,type User,type Visit,type RecordRow,type Identity} from './membership'
import {date,lookup,number} from './catalog'
import {CareDate} from './CareDate'
import './care.css'

const when=(iso:string)=>date(Date.parse(iso+'T12:00:00Z'))
const clock=(time:number)=>new Date(time).toLocaleTimeString('fa-IR',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const states={open:'آزاد',pending:'در انتظار تأیید',confirmed:'تأیید شده',rejected:'رد شده',cancelled:'لغو شده'}
const sex:Record<string,string>={unknown:'نامشخص',male:'نر',female:'ماده'}
const captions={identity:'شناسنامه',weight:'وزن',vaccine:'واکسن',offer:'زمان پذیرش',reserve:'درخواست نوبت'}
type Draft={kind:keyof typeof captions,pet?:Entry,record?:RecordRow,identity?:Identity,slot?:Visit}
type Data=Record<string,string|number>
function grams(mg:number){return (mg/1000).toLocaleString('fa-IR',{maximumFractionDigits:3})+' گرم'}
function WeightGraph({rows}:{rows:RecordRow[]}){
 if(!rows.length)return <p>با ثبت اولین وزن، روند تغییرات اینجا نمایش داده می‌شود.</p>
 const values=rows.map(x=>+x.value)
 const high=Math.max(...values),low=Math.min(...values)
 const end=Date.parse(rows[0].day),start=Date.parse(rows.at(-1)!.day)
 const points=rows.map((r,i)=>[12+336*(Date.parse(r.day)-start)/(end-start||1),high===low?57:96-80*(values[i]-low)/(high-low)])
 return <div className="care-chart">
  <strong>{grams(values[0])}</strong> · {when(rows[0].day)}
  {rows.length>1&&<>
   <svg viewBox="0 0 360 112" role="img" aria-label="تغییر وزن بر حسب گرم، از قدیمی‌ترین در چپ تا جدیدترین در راست">
    {[16,56,96].map(y=><path key={y} d={'M12 '+y+' H348'} stroke="var(--line)" strokeDasharray="4 4"/>)}
    <polyline points={points.map(p=>p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="2.5"/>
    {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r={rows.length>50?1.8:4} fill="currentColor"><title>{when(rows[i].day)} · {grams(values[i])}</title></circle>)}
   </svg>
   <div><span>{when(rows[0].day)}</span><span>{when(rows.at(-1)!.day)}</span></div>
   <small>کمترین {grams(low)} · بیشترین {grams(high)}</small>
  </>}
 </div>
}
export function Care({user,pets,today,edit}:{user:User,pets:Entry[],today:string,edit:(pet?:Entry)=>void}){
 const {request,busy}=useContext(Member)
 const [data,store]=useState<CareData>()
 const [focus,select]=useState(0)
 const [draft,set]=useState<Draft|null>(null)
 const [error,warn]=useState('')
 const [notice,tell]=useState('')
 const [tab,choose]=useState<'visits'|'open'|'archive'>('visits')
 const [filter,search]=useState('')
 const modal=useRef<HTMLDialogElement>(null)
 const pet=pets.find(x=>x.id===focus)||pets[0]
 const card=data?.identities.find(x=>x.pet===pet?.id)
 const rows=data?.history.filter(x=>x.pet===pet?.id)||[]
 const weights=rows.filter(x=>x.kind==='weight'), vaccines=rows.filter(x=>x.kind==='vaccine')
 const active=(x:Visit)=>x.time>Date.now()&&['open','pending','confirmed'].includes(x.status)
 const slots=data?.visits.filter(x=>active(x)&&!x.mine&&x.status==='open')||[]
 const mine=data?.visits.filter(x=>x.mine||x.status!=='open')||[]
 const visits=tab==='open'?slots.filter(v=>v.label.includes(filter.trim())):tab==='archive'?mine.filter(v=>!active(v)).reverse():mine.filter(active)
 function begin(value:Draft|null){warn('');tell('');set(value)}
 async function send(fields:Data,message=''){
   warn('');tell('')
   try{
     const result=await request('care',fields)
     if(!result.care)return
     store(result.care)
     if(fields.action!=='read')set(null)
     tell(message)
     if(['offer','reserve'].includes(String(fields.action)))choose('visits')
   }catch(e){warn((e as Error).message)}
 }
 useEffect(()=>{void send({action:'read'})},[])
 useEffect(()=>{if(draft)modal.current?.showModal()},[draft])
 function submit(event:FormEvent<HTMLFormElement>){
   event.preventDefault()
   if(!draft||busy)return
   const f=Object.fromEntries(new FormData(event.currentTarget)) as Record<string,string>
   const {kind,record,identity,slot}=draft
   const pet=draft.pet?.id||0
   if(kind==='identity')return void send({...f,action:kind,pet,version:identity?.version||0},'شناسنامه ذخیره شد.')
   if(kind==='reserve'&&slot)return void send({action:kind,visit:slot.id,status:slot.status,pet:+f.pet},'درخواست ارسال شد. تأیید مرکز را در نوبت‌های من بررسی کنید.')
   if(kind==='offer')return void send({action:kind,time:Date.parse(f.day+'T'+f.time+':00+03:30')},'زمان پذیرش باز شد.')
   const fields:Data={action:'record',pet,kind,day:f.day,record:record?.id||0,version:record?.version||0}
   if(kind==='weight'){
     const n=f.amount.trim().replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15)).replace('٫','.')
     if(!/^\d+(\.\d{1,3})?$/.test(n)){warn('وزن را با حداکثر سه رقم اعشار وارد کنید.');return}
     fields.mg=Math.round(Number(n)*Number(f.unit))
   }else{fields.value=f.value;fields.due=f.due}
   void send(fields,'سابقه ذخیره شد.')
 }
 function decision(v:Visit,action:string){
   if(confirm(({accept:'این نوبت تأیید شود؟',reject:'درخواست رد شود؟',cancel:'نوبت لغو شود؟'} as Record<string,string>)[action]))
     void send({action,visit:v.id,status:v.status},'وضعیت نوبت تغییر کرد.')
 }
 const feedback=<>{error&&<p role="alert" className="member-error">{error}</p>}{notice&&<p role="status" className="member-success">{notice}</p>}</>
 const record=draft?.record,identity=draft?.identity
 return <>
 <section className="vp-box vp-pets">
  <div className="vp-head"><h2><PawPrint size={21}/>حیوانات من</h2><button className="vp-add" onClick={()=>{select(0);edit()}}><Plus size={16}/>افزودن حیوان</button></div>
  {pets.length?<div className="vp-cards">{pets.map(x=>{
    const sp=lookup.get(x.detail)
    return <div key={x.id} className={x.id===pet.id?'care-selected':''}>
     <button className="care-pick" aria-pressed={pet.id===x.id} onClick={()=>select(x.id)}>{sp?.picture&&<img alt="" src={'/photos/'+sp.picture}/>}<span>{x.title}<small>{sp?.species}</small></span></button>
     <a href={sp?'/'+sp.id+'/':'/species/'}>راهنما</a>
     <button aria-label={'ویرایش '+x.title} onClick={()=>edit(x)}><Pencil size={16}/></button>
    </div>
  })}</div>:<p>با افزودن حیوان، شناسنامه، نمودار وزن و سوابق واکسن در دسترس قرار می‌گیرند.</p>}
  {pet&&data&&<div className="care-pass" key={pet.id}>
   <div className="vp-head"><h2><IdCard size={21}/>شناسنامهٔ {pet.title}</h2><button className="vp-add" onClick={()=>begin({kind:'identity',pet,identity:card})}>{card?'ویرایش':'تکمیل شناسنامه'}</button></div>
   <dl>{[['تولد',card?.birth?when(card.birth):''],['جنسیت',sex[card?.sex||'unknown']],['نژاد / رنگ',card?.breed],['میکروچیپ',card?.chip]].map(([k,v])=><div key={k}><dt>{k}</dt><dd dir="auto">{v||'—'}</dd></div>)}</dl>
   <div className="care-pair">{(['weight','vaccine'] as const).map(kind=>{
    const list=kind==='weight'?weights:vaccines
    return <section key={kind}>
     <div className="vp-head"><h2>{kind==='weight'?<Scale size={19}/>:<Syringe size={19}/>}{kind==='weight'?'روند وزن':'واکسیناسیون'}</h2><button className="vp-add" onClick={()=>begin({kind,pet})}><Plus size={15}/>ثبت {captions[kind]}</button></div>
     {kind==='weight'?<WeightGraph rows={weights}/>:!list.length&&<p>نام واکسن، تاریخ تزریق و تاریخ نوبت بعدی را از روی کارت واکسن وارد کنید.</p>}
     <div className="care-list">{list.map(r=><button key={r.id} onClick={()=>begin({kind,pet,record:r})}>
      <span>{kind==='weight'?grams(+r.value):r.value}<small>{when(r.day)}</small>
       {r.due&&<small className={r.due<today?'overdue':''}>نوبت بعدی ثبت‌شده · {when(r.due)}</small>}</span><Pencil size={15}/>
     </button>)}</div>
    </section>
   })}</div>
   <p>این اطلاعات فقط برای شماست و به‌عنوان گواهی رسمی واکسیناسیون اعتبار ندارد.</p>
  </div>}
 </section>
 <section className="vp-box care-visits">
  <div className="vp-head"><h2><CalendarCheck size={21}/>نوبت‌دهی</h2>
   <button className="vp-add" disabled={busy} onClick={()=>send({action:'read'},'اطلاعات به‌روز شد.')}><RefreshCw size={15}/>به‌روزرسانی</button></div>
  {!draft&&feedback}
  {data?.provider?<div className="care-provider">{data.provider}<button className="vp-add" onClick={()=>begin({kind:'offer'})}>افزودن زمان پذیرش</button></div>:user.role==='vet'&&<p>برای باز کردن زمان پذیرش، مرکز باید به تأیید مدیر وتوپدیا برسد.</p>}
  <div className="vp-tabs">{([['visits','نوبت‌های من'],['open','دریافت نوبت'],['archive','تاریخچه']] as const).map(([k,t])=><button disabled={busy} key={k} aria-pressed={tab===k} onClick={()=>{choose(k);void send({action:'read'})}}>{t}</button>)}</div>
  {tab==='open'&&!!slots.length&&<input aria-label="جست‌وجوی مرکز" placeholder="نام دامپزشک یا مرکز" value={filter} onChange={e=>search(e.target.value)}/>}
  {!data?<p>برای مشاهدهٔ اطلاعات، اتصال به سرور لازم است.</p>:!visits.length?<p>{tab==='open'?'زمان آزادی با این مشخصات وجود ندارد.':tab==='archive'?'سابقه‌ای در ۹۰ روز گذشته ندارید.':'هنوز نوبتی ندارید. برای دیدن زمان‌های آزاد، دریافت نوبت را انتخاب کنید.'}</p>:visits.map(v=>
   <article key={v.id}><div><strong>{v.label}</strong><small>{date(v.time)} · ساعت {clock(v.time)} به وقت تهران</small>
    {v.title&&<small>{v.title} · {lookup.get(v.detail||'')?.species} · کد {number(v.id)}</small>}</div>
    <b data-status={v.status}>{v.time<=Date.now()&&v.status==='pending'?'منقضی':states[v.status]}</b>
    {active(v)&&(tab==='open'?<button className="vp-add" onClick={()=>begin({kind:'reserve',slot:v})}>درخواست نوبت</button>:<>
     {v.mine&&v.status==='pending'&&data?.provider&&<><button className="vp-add" onClick={()=>decision(v,'accept')}>تأیید</button><button onClick={()=>decision(v,'reject')}>رد</button></>}
     {(!v.mine||v.status!=='pending'||!data?.provider)&&<button onClick={()=>decision(v,'cancel')}>لغو</button>}
    </>)}
   </article>)}
  <p>نوبت فقط پس از تأیید مرکز قطعی است. وضعیت را با «به‌روزرسانی» بررسی کنید. پیامک ارسال نمی‌شود.</p>
 </section>
 {draft&&<dialog className="account-box vp-dialog care-modal" ref={modal} onCancel={e=>{e.preventDefault();if(!busy)begin(null)}} aria-labelledby="care-title">
  <div className="vp-head"><h2 id="care-title">{captions[draft.kind]} {draft.pet?.title}</h2><button disabled={busy} aria-label="بستن" onClick={()=>begin(null)}><X size={20}/></button></div>
  <form onSubmit={submit}>
   {draft.kind==='identity'?<>
    <label>جنسیت<select name="sex" defaultValue={identity?.sex}>{Object.entries(sex).map(([k,t])=><option key={k} value={k}>{t}</option>)}</select></label>
    <label>نژاد یا رنگ<input name="breed" maxLength={48} defaultValue={identity?.breed}/></label>
    <label>شمارهٔ میکروچیپ<input name="chip" maxLength={40} dir="ltr" defaultValue={identity?.chip}/></label>
    <CareDate name="birth" label="تاریخ تولد" optional today={today} initial={identity?.birth}/>
   </>:draft.kind==='reserve'&&draft.slot?<>
    <strong>{draft.slot.label} · {date(draft.slot.time)} · {clock(draft.slot.time)}</strong>
    {pets.length?<label>انتخاب حیوان<select name="pet" defaultValue={pet?.id}>{pets.map(x=><option key={x.id} value={x.id}>{x.title} · {lookup.get(x.detail)?.species}</option>)}</select></label>:<p>ابتدا در بخش حیوانات من یک حیوان اضافه کنید.</p>}
    <small>با ارسال درخواست، نام و گونهٔ حیوان به مرکز نمایش داده می‌شود. سوابق خصوصی می‌مانند.</small>
   </>:<>
    {draft.kind==='weight'&&<div className="care-amount"><label>وزن<input name="amount" required inputMode="decimal" dir="ltr" defaultValue={record?+record.value/1000:''}/></label><label>واحد<select name="unit"><option value="1000">گرم</option><option value="1000000">کیلوگرم</option></select></label></div>}
    {draft.kind==='vaccine'&&<label>نام واکسن<input name="value" required maxLength={80} defaultValue={record?.value}/></label>}
    <CareDate label={draft.kind==='offer'?'تاریخ پذیرش':draft.kind==='weight'?'تاریخ وزن‌کشی':'تاریخ تزریق'} name="day" initial={record?.day} today={today} future={draft.kind==='offer'}/>
    {draft.kind==='vaccine'&&<CareDate name="due" label="نوبت بعدی" initial={record?.due} today={today} optional future/>}
    {draft.kind==='offer'&&<label>ساعت شروع به وقت تهران · ۳۰ دقیقه<select name="time" defaultValue="09:00">{Array.from({length:48},(_,i)=><option key={i}>{String(Math.floor(i/2)).padStart(2,'0')}:{i%2?'30':'00'}</option>)}</select></label>}
   </>}
   {feedback}<button className="primary" disabled={busy||draft.kind==='reserve'&&!pets.length}>{draft.kind==='reserve'?'ارسال درخواست':'ذخیره'}</button>
   {record&&<button type="button" className="vp-remove" disabled={busy} onClick={()=>{if(confirm('این سابقه حذف شود؟'))void send({action:'erase',record:record.id,version:record.version,pet:record.pet},'سابقه حذف شد.')}}><Trash2 size={16}/>حذف سابقه</button>}
  </form>
 </dialog>}
 </>
}
