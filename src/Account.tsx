import {useContext,useEffect,useState,type FormEvent} from 'react'
import {ArrowLeft,Bookmark,BookOpen,CalendarDays,Check,Eye,EyeOff,KeyRound,LayoutDashboard,LogOut,MapPin,MonitorDown,PawPrint,ShieldCheck,Stethoscope,UserRound,FileText,Calculator,LibraryBig} from 'lucide-react'
import {Member,type User} from './membership'
import {CopyText,List,Page,SectionTitle} from './ui'
import {date,lookup,number,type Item} from './catalog'
import './account.css'
import {Planner} from './Planner'

type Screen='login'|'register'|'reset'|'home'|'profile'|'security'
const labels={login:'ورود به حساب',register:'ساخت حساب',reset:'بازیابی رمز عبور',home:'پنل من',profile:'ویرایش پروفایل',security:'امنیت حساب'}
const vetLinks=[
  {icon:Calculator,name:'محاسبات بالینی',link:'/tools/'},
  {icon:BookOpen,name:'بانک داروها',link:'/drugs/'},
  {icon:FileText,name:'برگهٔ پس از ویزیت',link:'/aftercare/'},
  {icon:LibraryBig,name:'منابع بالینی',link:'/library/'}
]
const ownerLinks=[
  {icon:PawPrint,name:'حیوانات و گونه‌ها',link:'/species/'},
  {icon:FileText,name:'راهنمای مراقبت',link:'/guides/'},
  {icon:MapPin,name:'یافتن دامپزشک',link:'https://vetyab.ir/map'},
  {icon:LibraryBig,name:'دانشنامه',link:'/articles/'}
]
function Password({name,label,fresh=false}:{name:string,label:string,fresh?:boolean}){
 const [visible,show]=useState(false)
 return <label>{label}<span className="password-wrap">
   <input required name={name} type={visible?'text':'password'} autoComplete={fresh?'new-password':'current-password'} minLength={fresh?12:1} maxLength={128} dir="ltr"/>
   <button type="button" aria-label={visible?'پنهان کردن رمز':'نمایش رمز'} onClick={()=>show(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button>
 </span>{fresh&&name!=='repeat'&&<small>حداقل ۱۲ نویسه، ترجیحاً یک عبارت طولانی و منحصربه‌فرد</small>}</label>
}
function Identity({user}:{user?:User}){
 return <>
  <label>نام نمایشی<input required minLength={2} maxLength={60} name="name" autoComplete="nickname" defaultValue={user?.name} placeholder="نامی که در پنل می‌بینید"/></label>
  <fieldset><legend>پنل مناسب شما</legend><div className="role-picker">
   {(['owner','vet'] as const).map(role=><label key={role}>
    <input type="radio" name="role" value={role} defaultChecked={(user?.role||'owner')===role}/>
    {role==='vet'?<Stethoscope size={21}/>:<PawPrint size={21}/>}{role==='vet'?'دامپزشک':'صاحب حیوان'}
   </label>)}
  </div><small>این انتخاب برای شخصی‌سازی پنل است و اعتبار حرفه‌ای را تأیید نمی‌کند.</small></fieldset>
 </>
}
function Dashboard({user}:{user:User}){
 const saved=user.saved.map(id=>lookup.get(id)).filter((item):item is Item=>!!item)
 const vet=user.role==='vet'
 const species=saved.filter(x=>x.kind==='species'||x.kind==='guide')
 return <>
   <div className="dash-banner"><div>
     <p>{vet?'میز کار دامپزشک':'پنل صاحب حیوان'}</p><h1>سلام، {user.name}</h1>
     <div><CalendarDays size={16}/>عضو از {date(user.created)}<span>·</span><Bookmark size={16}/>{number(saved.length)} نشانک</div>
   </div>{vet?<a className="vp-product" href="/vetref/">
     <img src="/vetref/search-dark.webp" alt=""/>
     <span><b dir="ltr">VetRef Pro</b>جست‌وجو در کتاب‌های خودتان
       <strong><MonitorDown size={16}/>معرفی و دانلود<ArrowLeft size={15}/></strong></span>
   </a>:<img src="/fast/animals-420.webp" alt=""/>}</div>
   <div className="dash-links">{(vet?vetLinks:ownerLinks).map(({icon:Icon,name,link})=>
     <a key={link} href={link} {...(link.startsWith('http')?{target:'_blank',rel:'noreferrer'}:{})}><Icon size={24}/>{name}<ArrowLeft size={16}/></a>)}</div>
   {user.entries&&<Planner key={user.id} user={user}/>}
   <SectionTitle title="گونه‌های نشان‌شده" icon={PawPrint} link="/species/" text="انتخاب گونه"/>
   {species.length?<div className="my-species">{species.map(x=><a href={'/'+x.id+'/'} key={x.id}><img alt="" src={'/photos/'+x.picture}/>{x.species}</a>)}</div>:
     <p className="account-tip">در <a href="/species/">اطلس گونه‌ها</a> کنار حیوان مورد نظرتان روی نشانک بزنید تا راهنماهایش اینجا در دسترس باشند.</p>}
   <SectionTitle title="آخرین نشانک‌ها" icon={Bookmark} link="/saved/" text="همه نشانک‌ها"/>
   {saved.length?<List items={saved.slice(0,6)}/>:<p className="account-tip">با نشان کردن یک مقاله، دارو یا ابزار، آن را در همهٔ دستگاه‌هایتان پیدا کنید. <a href="/explore/">مرور بخش‌ها</a></p>}
   <p className="member-foot">این حساب مخصوص وتوپدیاست. سامانه‌های دیگر از جمله VetRef Pro ورود و اشتراک جداگانه دارند.</p>
 </>
}

export default function Account(){
 const {user,checked,busy,enabled,request,offline,refresh}=useContext(Member)
 const [screen,setScreen]=useState<Screen>('login')
 const [error,warn]=useState('')
 const [notice,notify]=useState('')
 const [recovery,setCode]=useState<{code:string,member:number}|null>(null)
 const code=recovery?.member===user?.id?recovery?.code:null
 const [credential,choose]=useState<'password'|'recovery'|'delete'>('password')
 const mode=user?(['profile','security'].includes(screen)?screen:'home'):(['register','reset'].includes(screen)?screen:'login')
 useEffect(()=>{document.title=labels[mode]+' | وتوپدیا'},[mode])
 useEffect(()=>{if(!user)setCode(null)},[user])
 function change(s:Screen){setScreen(s);warn('');notify('');choose('password')}
 if(!enabled)return <Page title="حساب کاربری" narrow><p>سرویس عضویت در این نسخه هنوز فعال نشده است.</p></Page>
 if(!checked)return <Page title="حساب کاربری" narrow><p role="status">در حال بررسی ورود…</p></Page>
 if(offline)return <Page title="اتصال به حساب برقرار نشد" narrow><button className="primary" onClick={refresh}>تلاش دوباره</button></Page>
 async function submit(event:FormEvent<HTMLFormElement>){
   event.preventDefault()
   if(busy)return
   const form=event.currentTarget
   const fields=Object.fromEntries(new FormData(form)) as Record<string,string>
   const route=mode==='security'?credential:mode
   warn('');notify('')
   if('repeat' in fields&&fields.repeat!==(fields.next||fields.password)){warn('دو رمز واردشده یکسان نیستند.');return}
   delete fields.repeat
   if(route==='delete'&&!window.confirm('حساب، کارها، حیوانات و نشانک‌های آن برای همیشه حذف شوند؟'))return
   try{
     const result=await request(route,fields)
     if(result.code&&result.user)setCode({code:result.code,member:result.user.id})
     form.reset()
     change(result.user?'home':'login')
     if(route==='profile')notify('پروفایل ذخیره شد.')
     if(route==='delete')notify('حساب شما حذف شد.')
     window.scrollTo(0,0)
   }catch(e){warn((e as Error).message)}
 }
 const feedback=<>{error&&<p role="alert" className="member-error">{error}</p>}{notice&&<p role="status" className="member-success">{notice}</p>}</>
 if(user&&code)return <div className="wrap recovery-panel account-box">
   <KeyRound size={36}/><h1>کد بازیابی را نگه دارید</h1>
   <p>نام کاربری شما <bdi>{user.username}</bdi> است. این کد فقط همین بار نمایش داده می‌شود. در صورت فراموشی رمز، برای دسترسی دوباره به حساب به آن نیاز دارید.</p>
   <code dir="ltr">{code}</code><CopyText value={code}>کپی کد بازیابی</CopyText>
   <p>کد را در محل امنی ذخیره کنید و در اختیار کسی نگذارید. هر کد جدید جایگزین کد قبلی می‌شود.</p>
   <button className="primary" onClick={()=>{setCode(null);change('home')}}><Check size={18}/>کد را ذخیره کردم، ورود به پنل</button>
 </div>
 if(!user)return <div className="wrap join-layout">
   <section className="join-art">
    <div><span>وتوپدیا برای شما</span><h2>از جست‌وجو تا مراقبت</h2>
    <p>گونه‌ها، مقاله‌ها و ابزارهای مورد علاقه‌تان را نشان کنید و روی گوشی یا کامپیوتر دوباره به آن‌ها دسترسی داشته باشید.</p></div>
    <img alt="" src="/fast/animals-660.webp"/>
   </section>
   <section className="account-box join">
     <div className="account-switch">{(['login','register'] as const).map(s=><button key={s} onClick={()=>change(s)} aria-pressed={mode===s}>{s==='register'?'ثبت‌نام':'ورود'}</button>)}</div>
     <h1>{labels[mode]}</h1>
     <form key={mode} onSubmit={submit}>
       {mode==='register'&&<Identity/>}
       <label>نام کاربری<input required dir="auto" minLength={3} maxLength={32} name="username" autoComplete="username" autoCapitalize="none" spellCheck={false}/>
       {mode==='register'&&<small>۳ تا ۳۲ نویسه، با حرف شروع شود. حرف فارسی یا انگلیسی، عدد و زیرخط مجاز است.</small>}</label>
       {mode==='reset'&&<label>کد بازیابی<input required name="code" dir="ltr" autoComplete="off" maxLength={60} spellCheck={false}/></label>}
       <Password name={mode==='reset'?'next':'password'} label={mode==='reset'?'رمز عبور جدید':'رمز عبور'} fresh={mode!=='login'}/>
       {mode!=='login'&&<Password name="repeat" label="تکرار رمز عبور" fresh/>}
       {mode==='login'&&<button type="button" className="textlink" onClick={()=>change('reset')}>رمز را فراموش کرده‌اید؟</button>}
       {mode==='register'&&<p className="privacy-hint">نام، نوع پنل، نشانک‌ها، سوابق حیوانات، نوبت‌ها و کارها در حساب ذخیره می‌شوند. کد بازیابی بعد از ثبت‌نام فقط یک بار نمایش داده می‌شود.</p>}
       {feedback}
       <button className="primary" disabled={busy}>{busy?'در حال بررسی…':labels[mode]}<ArrowLeft size={19}/></button>
     </form>
   </section>
 </div>

 return <div className="wrap dashboard">
   <aside>
     <div className="member-identity"><span>{user.name.slice(0,1)}</span><div><h3>{user.name}</h3><bdi>@{user.username}</bdi></div></div>
     <nav aria-label="حساب کاربری">
       {([['home',LayoutDashboard],['profile',UserRound],['security',ShieldCheck]] as const).map(([id,Icon])=>
        <button key={id} aria-pressed={mode===id} onClick={()=>change(id)}><Icon size={18}/>{labels[id]}</button>)}
       <button disabled={busy} onClick={async()=>{try{await request('logout');change('login')}catch(e){warn((e as Error).message)}}}><LogOut size={18}/>خروج</button>
     </nav>
   </aside>
   <section>{mode==='home'?<>{feedback}<Dashboard user={user}/></>:<div className="account-box edit">
     <h1>{labels[mode]}</h1>
     {mode==='security'&&<div className="account-switch">{(['password','recovery','delete'] as const).map(s=><button key={s} aria-pressed={credential===s} onClick={()=>{choose(s);warn('')}}>{s==='password'?'رمز عبور':s==='recovery'?'بازیابی':'حذف حساب'}</button>)}</div>}
     <form key={mode+credential} onSubmit={submit}>
       {mode==='profile'?<Identity user={user}/>:<>
         <p>{credential==='delete'?'حذف حساب دائمی است و تمام کارها، حیوانات و نشانک‌های این حساب را پاک می‌کند.':'پس از تأیید، کد بازیابی جدید می‌گیرید و از دستگاه‌های دیگر خارج می‌شوید.'}</p>
         <Password name="password" label="رمز عبور فعلی"/>
         {credential==='password'&&<><Password name="next" label="رمز عبور جدید" fresh/><Password name="repeat" label="تکرار رمز جدید" fresh/></>}
       </>}
       {feedback}
       <button disabled={busy} className={'primary'+(credential==='delete'?' danger':'')}>{mode==='profile'?'ذخیره تغییرات':credential==='delete'?'حذف دائمی حساب':credential==='password'?'تغییر رمز عبور':'دریافت کد جدید'}</button>
     </form>
   </div>}</section>
 </div>
}
