import {useState,useContext,useEffect} from 'react'
import {ArrowLeft, ArrowUpLeft, Bookmark, ChevronLeft, FileText, Globe2, LibraryBig, ShieldAlert, Stethoscope} from 'lucide-react'
import {articles, books, calculators, catalogue, domestic, glossary, handouts, kinds, linkProps, lookup, number, photo, references, systems, at, type Item} from './catalog'
import {find, loadBodies} from './search'
import {Filter, List, More, Page, PhotoCard, Save, Saved, SectionTitle} from './ui'
import {sections} from './Home'
import {Member} from './membership'

export const collections:Record<string,[string,string,Item[],string]>={
  articles:['مقالات دانشنامه','مجموعهٔ فارسی اگزوتیک با مهدیار برای مطالعه و آموزش صاحبان حیوانات.',articles,'جست‌وجو در عنوان، موضوع و گونه'],
  species:['اطلس گونه‌ها','یک حیوان را انتخاب کنید تا راهنماها و منابع مرتبط را ببینید.',[...domestic,...handouts],'نام فارسی یا انگلیسی حیوان'],
  guides:['راهنمای صاحب حیوان','راهنمای هر حیوان را برای چاپ باز کنید یا با کد QR و لینک عمومی به صاحب حیوان بدهید.',handouts,'انتخاب حیوان، مثلاً عروس هلندی'],
  drugs:['بانک داروها','واژه‌نامهٔ فارسی و انگلیسی نام‌های دارویی، مکمل‌ها و اقلام درمانی از Vet Hospital.',glossary,'نام فارسی، انگلیسی یا گروه دارویی'],
  systems:['سامانه‌ها','از اینجا به خدمات و سامانه‌های مستقل دسترسی دارید. هر سامانه حساب و سطح دسترسی خودش را دارد.',systems,'جست‌وجوی سامانه یا خدمت'],
  library:['کتابخانه','راهنماهای بالینی بین‌المللی، معرفی کتاب‌های تخصصی و برگه‌های مراقبت فارسی.',[...references,...books,...handouts],'جست‌وجوی عنوان، ناشر یا موضوع'],
  search:['جست‌وجوی سراسری','با نام فارسی یا انگلیسی در همهٔ بخش‌ها جست‌وجو کنید.',catalogue,'نام دارو، بیماری، حیوان یا ابزار']
}
export const isCollection=(path:string)=>Object.hasOwn(collections,path)
export function Browse({path,start}:{path:string,start:URLSearchParams}){
  const {ids,ready}=useContext(Saved)
  const {user}=useContext(Member)
  const deep=['search','articles'].includes(path)
  const [,arrived]=useState(false)
  useEffect(()=>{if(deep)loadBodies().then(arrived)},[deep])
  const [title,desc,items,hint]=path==='saved'
    ? ['نشان‌شده‌ها',user?'نشانک‌های حساب شما در دستگاه‌های مختلف در دسترس‌اند.':'این فهرست فقط در همین مرورگر نگهداری می‌شود.',ids.map(id=>lookup.get(id)).filter((i):i is Item=>!!i),'جست‌وجو در نشان‌شده‌ها'] as const
    : collections[path]
  const [query,setQuery]=useState(start.get('q')||'')
  const [group,setGroup]=useState(start.get('group')||'')
  const [limit,more]=useState(Math.max(16,Number((typeof history==='undefined'?0:history.state?.limit))||0))
  const byKind=['search','saved','library'].includes(path)
  function tags(x:Item){return byKind?[kinds[x.kind]]:path==='drugs'?x.groups!:[x.category]}
  const allGroups=[...new Set(items.flatMap(tags))]
  const {items:matches,near}=find(query,items,deep)
  const active=allGroups.includes(group)?group:''
  const filtered=active?matches.filter(item=>tags(item).includes(active)):matches
  const shown=filtered.slice(0,limit)
  function update(q:string,g:string){
    setQuery(q);setGroup(g);more(16)
    const params=new URLSearchParams()
    if(q)params.set('q',q)
    if(g)params.set('group',g)
    history.replaceState({limit:16},'',at(path+(params.size?'?'+params:'')))
  }
  const action=path==='drugs'?<a className="primary" href="/calc/dose/">محاسبه دوز<ArrowLeft size={17}/></a>:undefined
  if(path==='saved'&&!ready)return <Page title={title} desc={desc}><p>در حال بارگذاری…</p></Page>
  return <Page title={title} desc={desc} action={action}>
    {path==='drugs'&&<div className="warning"><ShieldAlert size={20}/>این فهرست پیش‌نویس است. معادل‌ها و گروه‌ها نیاز به بازبینی دارند و مبنای انتخاب دارو یا تجویز نیستند.</div>}
    {items.length>0&&<>
      <div className="filter-row">
        <Filter value={query} change={s=>update(s,active)} hint={hint}/>
        {path==='drugs'&&<select value={active} aria-label="گروه دارویی" onChange={e=>update(query,e.target.value)}>
          <option value="">همه گروه‌ها</option>{allGroups.sort((a,b)=>a.localeCompare(b,'fa')).map(g=><option key={g}>{g}</option>)}
        </select>}
        <span aria-live="polite">{number(filtered.length)} مورد</span>
      </div>
      {path!=='drugs'&&<div className="tabs filters">{['',...allGroups].map(g=>{
        const total=g?matches.filter(x=>tags(x).includes(g)).length:matches.length
        if(query.trim()&&g&&g!==active&&!total)return null
        return <button key={g} aria-pressed={g===active} onClick={()=>update(query,g)}>{g||'همه'}{query.trim()&&<small>{number(total)}</small>}</button>
      })}</div>}
    </>}
    {near&&shown.length>0&&<p className="near" role="status">موردی با همهٔ این کلمات پیدا نشد. این‌ها نزدیک‌ترین نتیجه‌ها هستند.</p>}
    {path==='saved'&&!items.length?<div className="blank"><Bookmark size={40}/><h3>هنوز چیزی نشان نکرده‌اید</h3><p>کنار مقاله، ابزار یا دارو روی نشانک بزنید تا اینجا در دسترس باشد.</p><a className="primary" href="/explore/">مرور بخش‌ها<ArrowLeft size={17}/></a></div>
    :shown.length&&path==='articles'?<div className="cards">{shown.map(x=><PhotoCard key={x.id} item={x}/>)}</div>
    :shown.length&&['species','guides'].includes(path)?<div className="cards species-grid">{shown.map(x=><article key={x.id} className="animal">
      <a {...linkProps(x)}><img alt="" src={photo(x)} loading="lazy"/><div><h3>{x.species}</h3><small dir="ltr">{x.subtitle}</small></div></a><Save item={x}/>
    </article>)}</div>
    :<List items={shown} empty={active&&matches.length?<><h3>در این گروه نتیجه‌ای پیدا نشد</h3>
      <button className="outline" onClick={()=>update(query,'')}>دیدن {number(matches.length)} مورد در همهٔ گروه‌ها<ArrowLeft size={16}/></button></>:undefined}/>}
    <More total={filtered.length} shown={limit} increase={()=>{history.replaceState({limit:limit+16},'');more(limit+16)}}/>
    {path==='systems'&&<div className="note">
      <h3>برنامه‌های داخلی</h3><p>مانوک برای پیگیری ویزیت و پروندهٔ حیوان، Vet Hospital برای مدیریت درمانگاه و VetRef Pro برای جست‌وجو در کتابخانهٔ محلی طراحی شده‌اند. وتوپدیا به داده‌های این برنامه‌ها دسترسی ندارد.</p>
    </div>}
  </Page>
}
export function Tools(){
  return <Page title="ابزارهای بالینی" desc="محاسبه‌گرهای وتوپدیا روی همین دستگاه اجرا می‌شوند. مقدارهای واردشده ذخیره یا ارسال نمی‌شوند.">
    <SectionTitle title="محاسبه‌گرها" icon={Stethoscope}/>
    <div className="tool-directory">{calculators.map((item,index)=><article key={item.id}><a href={at(item.id)}>
      <span className="tool-number">{number(index+1).padStart(2,'۰')}</span>
      <h2>{item.title}</h2><p>{item.info}</p>
      <span className="textlink">باز کردن محاسبه‌گر<ArrowLeft size={17}/></span>
    </a><Save item={item}/></article>)}</div>
    <a className="outline" style={{marginTop:18}} href="/aftercare/"><FileText size={18}/>ساخت برگهٔ مراقبت پس از ویزیت</a>
    <div className="subsection"><SectionTitle title="ابزارهای دیگر" icon={Globe2} link="/systems/" text="همه سامانه‌ها"/>
      <List items={systems.slice(0,4)}/></div>
  </Page>
}
export function Explore(){
  return <Page title="همه بخش‌ها" desc="برای پیدا کردن یک منبع یا انجام یک کار بالینی، از اینجا شروع کنید.">
    <div className="directory">{sections.map(({to,icon:Icon,title,info})=><a href={at(to)} key={to}>{to==='vetdose'||to==='vetyab'?<img className="type-icon" src={`/products/${to}.webp`} alt=""/>:<span className="type-icon"><Icon/></span>}<div><h3>{title}</h3><p>{info}</p></div><ChevronLeft size={18}/></a>)}</div>
  </Page>
}
export function About(){
  return <Page title="درباره وتوپدیا" narrow>
    <div className="about-intro"><img src="/images/animals-clear.webp" alt=""/><div><h2>از معاینه تا پیگیری</h2>
      <p>وتوپدیا حاصل کار دکتر مهدیار رمزگویان در طب پرندگان، خزندگان و حیوانات اگزوتیک و توسعهٔ ابزارهای دامپزشکی است. هدف این است که دامپزشک در فاصلهٔ کوتاه بین دو ویزیت بتواند به منبع برگردد، یک محاسبه را بررسی کند و راهنمای فارسی مراقبت را به صاحب حیوان بدهد.</p>
      <a className="textlink" href="https://exoticsbymahdiyar.ir/about/" target="_blank" rel="noreferrer">درباره دکتر مهدیار رمزگویان<ArrowUpLeft size={17}/></a></div>
    </div>
    <div className="prose about">
      <h2>منابع و حدود استفاده</h2>
      <p>مقاله‌ها و برگه‌های مراقبت از «اگزوتیک با مهدیار» برای آموزش صاحبان حیوانات گردآوری شده‌اند. برای مطالعهٔ حرفه‌ای، در <a href="/library/">کتابخانه</a> به راهنماهای انجمن‌های دامپزشکی و منابع اصلی مراجعه کنید. هماهنگی هر راهنما با گونه، شرایط بیمار و ضوابط محل کار به بررسی دامپزشک نیاز دارد.</p>
      <p>فهرست دارویی Vet Hospital در مرحلهٔ بازبینی است. محاسبه‌گرها فقط مقادیر ورودی را به کمک فرمول نمایش‌داده‌شده تبدیل می‌کنند. انتخاب دارو و دوز با دامپزشک است.</p>
      <h2>حریم خصوصی</h2>
      <p>نشانک‌های مهمان و انتخاب حالت نمایش در مرورگرتان می‌مانند. بعد از ورود، نشانک‌های حساب روی سرور ذخیره می‌شوند. جست‌وجو روی همین دستگاه انجام می‌شود و عبارت جست‌وجو ممکن است در تاریخچهٔ مرورگر دیده شود. اطلاعات هویتی و مشخصات بیماران را در جست‌وجو وارد نکنید. سامانه‌های بیرونی، از جمله ابزارهای هوش مصنوعی، سیاست‌های مستقل دارند.</p>
      <p>برای عضویت، نام کاربری، نام نمایشی، نوع پنل و تاریخ عضویت ثبت می‌شوند. شناسنامه و سوابق وزن و واکسن حیوانات، نوبت‌ها و کارهایی که ثبت می‌کنید نیز در حساب ذخیره می‌شوند. با درخواست نوبت، مرکز انتخابی فقط نام و گونهٔ حیوان و مشخصات نوبت را می‌بیند. زمان‌های آزاد و عنوان مرکز برای اعضا نمایش داده می‌شوند.</p>
      <p>برای نگه داشتن ورود و شناختن مرورگرهایی که قبلاً با آن‌ها وارد شده‌اید از کوکی استفاده می‌شود. در بخش امنیت حساب می‌توانید رمز را تغییر دهید، کد بازیابی تازه بگیرید یا پس از لغو نوبت‌های فعال حساب و همهٔ داده‌هایش را حذف کنید. متن برگهٔ ویزیت و ورودی محاسبه‌گرها در حساب ذخیره نمی‌شوند.</p>
    </div>
  </Page>
}
