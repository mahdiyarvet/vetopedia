import {useContext,useEffect,useRef,useState,type FormEvent} from 'react'
import {CalendarDays,Check,ChevronLeft,ChevronRight,ClipboardCheck,PawPrint,Pencil,Plus,Trash2,X} from 'lucide-react'
import {Member,type Entry,type User} from './membership'
import {domestic,handouts,lookup,number,date} from './catalog'
import './planner.css'

const species=[...domestic,...handouts]
const iran=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'})
const jalali=new Intl.DateTimeFormat('fa-IR',{day:'numeric',timeZone:'Asia/Tehran'})
const month=new Intl.DateTimeFormat('fa-IR',{month:'long',year:'numeric',timeZone:'Asia/Tehran'})
const day=(key:string)=>Date.parse(key+'T12:00:00Z')
const move=(key:string,n:number)=>new Date(day(key)+86400000*n).toISOString().slice(0,10)
function Calendar({value,select,counts}:{value:string,select:(s:string)=>void,counts:Map<string,number>}){
 const [expanded,expand]=useState(false)
 const label=month.format(day(value))
 let start=value
 if(expanded)while(jalali.format(day(start))!=='۱')start=move(start,-1)
 start=move(start,-((new Date(day(start)).getUTCDay()+1)%7))
 const days=Array.from({length:expanded?42:7},(_,i)=>move(start,i))
 function advance(step:number){
   let target=move(value,step*7)
   if(expanded){
     target=value
     while(month.format(day(target))===label)target=move(target,step)
   }
   if(target.startsWith('20'))select(target)
 }
 return <div className="vp-calendar">
  <div><button type="button" aria-label="قبلی" onClick={()=>advance(-1)}><ChevronRight size={18}/></button>
   <button type="button" aria-expanded={expanded} onClick={()=>expand(!expanded)}>{label} · {expanded?'نمای هفته':'نمای ماه'}</button>
   <button type="button" aria-label="بعدی" onClick={()=>advance(1)}><ChevronLeft size={18}/></button></div>
  <div className="vp-days">
   {'ش ی د س چ پ ج'.split(' ').map(x=><small key={x}>{x}</small>)}
   {days.map(key=><button type="button" key={key} disabled={!key.startsWith('20')} aria-label={date(day(key))} aria-pressed={key===value}
    className={month.format(day(key))===label?'':'adjacent'} onClick={()=>select(key)}>
    {jalali.format(day(key))}{counts.has(key)&&<i/>}</button>)}
  </div>
 </div>
}
type Draft={kind:Entry['kind'],item?:Entry}
export function Planner({user}:{user:User}){
 const {request,busy}=useContext(Member)
 const [today,setToday]=useState(()=>iran.format(Date.now()))
 const [selected,select]=useState(today)
 const [filter,filterBy]=useState<'all'|'late'|'day'|'done'>('all')
 const [draft,edit]=useState<Draft|null>(null)
 const [due,setDue]=useState(today)
 const [error,warn]=useState('')
 const [limit,show]=useState(4)
 const dialog=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
   const timer=setInterval(()=>setToday(iran.format(Date.now())),30000)
   return ()=>clearInterval(timer)
 },[])
 useEffect(()=>{if(draft)dialog.current?.showModal()},[draft])
 const pets=user.entries.filter(x=>x.kind==='pet')
 const tasks=user.entries.filter(x=>x.kind==='task').sort((a,b)=>a.detail.localeCompare(b.detail))
 const open=tasks.filter(x=>!x.done)
 const counts=new Map<string,number>()
 for(const x of open)counts.set(x.detail,(counts.get(x.detail)||0)+1)
 const late=open.filter(x=>x.detail<today)
 const list={all:open,late,day:open.filter(x=>x.detail===selected),done:tasks.filter(x=>x.done).reverse()}[filter]
 const pet=draft?.kind==='pet'
 const vet=user.role==='vet'
 function begin(kind:Entry['kind'],item?:Entry){
   warn('');edit({kind,item});setDue(item?.detail||(filter==='day'?selected:today))
 }
 function tab(key:typeof filter){filterBy(key);show(4)}
 async function save(action:string,kind:Entry['kind'],item?:Entry,fields={}){
   if(busy)return
   if(action==='remove'&&!confirm('«'+item?.title+'» حذف شود؟'))return
   warn('')
   try{
     await request('planner',{action,kind,...(item?{entry:item.id,revision:item.revision}:{}),...fields})
     if(kind==='task'&&(action==='add'||action==='edit')){select(due);tab(item?.done?'done':'day')}
     edit(null)
   }catch(e){warn((e as Error).message)}
 }
 function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault()
   if(!draft)return
   const fields=Object.fromEntries(new FormData(e.currentTarget))
   void save(draft.item?'edit':'add',draft.kind,draft.item,{...fields,...(!pet?{detail:due}:{})})
 }
 const add=(kind:Entry['kind'])=><button className="vp-add" onClick={()=>begin(kind)}><Plus size={16}/>{kind==='pet'?'افزودن حیوان':'کار جدید'}</button>
 return <>
  {error&&!draft&&<p role="alert" className="member-error">{error}</p>}
  <div className="vp-grid">
   <section className="vp-box">
    <div className="vp-head"><h2><CalendarDays size={21}/>{vet?'پیگیری‌های من':'برنامهٔ مراقبت'}</h2>{add('task')}</div>
    <div className="vp-agenda">
     <div><Calendar value={selected} select={s=>{select(s);tab('day')}} counts={counts}/>
      <button className="vp-today" onClick={()=>{select(today);tab('day')}}>امروز، {date(day(today))}</button></div>
     <div>
      <div className="vp-tabs">{([['all','باز',open.length],['day',selected===today?'امروز':'روز منتخب',counts.get(selected)||0],['late','عقب‌افتاده',late.length],['done','انجام‌شده',tasks.length-open.length]] as const).map(([k,label,n])=>
       <button key={k} aria-pressed={filter===k} onClick={()=>tab(k)}>{label} {number(n)}</button>)}</div>
      {list.length?list.slice(0,limit).map(x=><div key={x.id} className="vp-task">
       <button disabled={busy} className="vp-tick" aria-pressed={!!x.done} aria-label={x.done?'بازگرداندن به فهرست':'انجام شد'} onClick={()=>save('toggle','task',x)}>{!!x.done&&<Check size={15}/>}</button>
       <button onClick={()=>begin('task',x)}><strong>{x.title}</strong><small className={!x.done&&x.detail<today?'overdue':''}>{x.detail===today?'امروز':date(day(x.detail))}</small><Pencil size={15}/></button>
      </div>):<div className="vp-empty"><ClipboardCheck size={26}/>{filter==='day'?date(day(selected))+' کاری ثبت نشده است.':filter==='done'?'هنوز کاری را تمام نکرده‌اید.':filter==='late'?'کار عقب‌افتاده ندارید.':vet?'پیگیری بعدی را با «کار جدید» ثبت کنید.':'زمان ویزیت یا رسیدگی بعدی را ثبت کنید.'}</div>}
      {limit<list.length&&<button className="vp-today" onClick={()=>show(limit+8)}>نمایش بیشتر</button>}
     </div>
    </div>
   </section>
   {(!vet||pets.length>0)&&<section className="vp-box vp-pets">
    <div className="vp-head"><h2><PawPrint size={21}/>حیوانات من</h2>{add('pet')}</div>
    {pets.length? <div className="vp-cards">{pets.map(x=>{
     const sp=lookup.get(x.detail)
     return <div key={x.id}><a href={sp?'/'+sp.id+'/':'/species/'}>{sp?.picture&&<img alt="" src={'/photos/'+sp.picture}/>}<span>{x.title}<small>{sp?.species||'انتخاب گونه'} · راهنما</small></span></a>
      <button aria-label={'ویرایش '+x.title} onClick={()=>begin('pet',x)}><Pencil size={16}/></button></div>
    })}</div>:<p>نام و گونهٔ حیوانتان را وارد کنید تا راهنمای مخصوص آن را همین‌جا ببینید.</p>}
   </section>}
  </div>
  {draft&&<dialog className="account-box vp-dialog" ref={dialog} aria-labelledby="vp-title" onCancel={e=>{e.preventDefault();if(!busy){warn('');edit(null)}}}>
   <div className="vp-head"><h2 id="vp-title">{draft.item?'ویرایش': 'افزودن'} {pet?'حیوان':'کار'}</h2><button disabled={busy} aria-label="بستن" onClick={()=>{warn('');edit(null)}}><X size={20}/></button></div>
   <form onSubmit={submit}>
    <label>{pet?'نام حیوان':'عنوان کار'}<input autoFocus required maxLength={pet?32:90} name="title" defaultValue={draft.item?.title} placeholder={pet?'مثلاً پسته':vet?'مثلاً مرور منابع جدید':'مثلاً ویزیت پسته'}/></label>
    {pet?<label>گونه<select required name="detail" defaultValue={draft.item?.detail||''}><option value="" disabled>انتخاب گونه</option>{species.map(x=><option key={x.id} value={x.id}>{x.species}</option>)}</select></label>:<>
    <div>تاریخ پیگیری · {date(day(due))}<Calendar key={draft.item?.id} value={due} select={setDue} counts={counts}/></div>
    <small>این کار فقط در پنل نمایش داده می‌شود. پیامکی ارسال نمی‌شود. اطلاعات هویتی و پزشکی بیماران را وارد نکنید.</small></>}
    {error&&<p role="alert" className="member-error">{error}</p>}
    <button className="primary" disabled={busy}>ذخیره {pet?'حیوان':'کار'}</button>
    {draft.item&&<button className="vp-remove" type="button" disabled={busy} onClick={()=>save('remove',draft.kind,draft.item)}><Trash2 size={16}/> حذف {pet?'حیوان':'کار'}</button>}
   </form>
  </dialog>}
 </>
}
