import {useEffect, useState} from 'react'
import {ArrowLeft, BookOpen, Calculator, ChevronLeft, Compass, Globe2, LayoutGrid, LibraryBig, MapPin, PawPrint, Pill, Stethoscope, Sun, ScanLine, FileText,FolderHeart} from 'lucide-react'
import {recordsUrl} from './records'
import {articles, lookup, number, handouts, references, searchURL, at, photo, type Item} from './catalog'
import {PhotoCard, SearchBox, SectionTitle, List} from './ui'
import ProductPreview from './ProductPreview'
import {ProductLinks} from './ProductLanding'

const quick=[
  ['drugs','بانک داروها','جست‌وجوی فارسی و انگلیسی','vials'],
  ['tools','محاسبه‌گرها','دوز، مایعات و تبدیل واحد','calculator'],
  ['species','اطلس گونه‌ها','شناخت و مراقبت از حیوانات','animals'],
  ['library','کتابخانه','کتاب‌ها و راهنماهای بالینی','books']
]
const suggestions=['ملوکسیکام','عروس هلندی','مایع‌درمانی','ایگوانا']
const choices=['همه','دام کوچک','پرندگان','خزندگان','پستانداران کوچک','دام بزرگ']
const guidePicks=['cockatiel','rabbit','african-grey','bearded-dragon','budgerigar','ball-python']
  .map(slug=>lookup.get('guide/'+slug)).filter((item):item is Item=>!!item)
const featured=['article/chronic-egg-laying-birds','article/reptile-uvb-lighting','article/dental-jaw-abscess-rabbits','reference/fluids'].map(key=>lookup.get(key)!)
export const sections=[
 {to:'vetref',icon:LibraryBig,title:'VetRef Pro',info:'جست‌وجو در کتاب‌های PDF دامپزشکی'},
 {to:'vetdose',icon:Pill,title:'وت‌دوز پرو',info:'فرمولاری و محاسبات دارویی'},
 {to:'vetyab',icon:MapPin,title:'وت‌یاب',info:'نقشه و فهرست مراکز دامپزشکی'},
 {to:'aftercare',icon:FileText,title:'برگهٔ پس از ویزیت',info:'دستور مراقبت و زمان پیگیری'},
 {to:'articles',icon:BookOpen,title:'مقالات دانشنامه',info:number(articles.length)+' مقالهٔ فارسی'},
 {to:'drugs',icon:Pill,title:'بانک داروها',info:'فرهنگ نام‌های دارویی'},
 {to:'tools',icon:Calculator,title:'محاسبه‌گرها',info:'محاسبات کاربردی بالینی'},
 {to:'species',icon:PawPrint,title:'اطلس گونه‌ها',info:'مرور منابع بر اساس حیوان'},
 {to:'guides',icon:FileText,title:'راهنمای صاحب حیوان',info:number(handouts.length)+' فایل برای بعد از ویزیت'},
 {to:'library',icon:LibraryBig,title:'کتابخانه',info:'کتاب‌ها و دستورالعمل‌ها'},
 {to:'systems',icon:Globe2,title:'سامانه‌ها',info:'خدمات دامپزشکی و ارجاع'},
 {to:'systems?group=ارجاع',icon:MapPin,title:'ارجاع بیمار',info:'دامپزشکان و بیمارستان‌ها'},
 {to:'search',icon:Compass,title:'جست‌وجوی سراسری',info:'همهٔ منابع وتوپدیا'}
]
export default function Home(){
  const [category,choose]=useState(choices[0])
  useEffect(()=>{document.title='وتوپدیا | مرجع جامع دامپزشکی ایران'},[])
  const picks=category==='همه'?featured:[...articles,...references].filter(a=>a.category===category||(category==='دام بزرگ'&&['اسب','دام سبک'].includes(a.category))).slice(0,4)
  return <>
    <section className="ref-launch" aria-labelledby="product-name">
      <div className="wrap launch-grid">
        <div className="launch-copy">
          <div className="launch-kicker"><LibraryBig size={20}/>جست‌وجو در منابع دامپزشکی</div>
          <h2 id="product-name" dir="ltr">VetRef <span>Pro</span></h2>
          <strong>فارسی بپرسید، به صفحهٔ کتاب برسید</strong>
          <p>در کتاب‌های PDF خودتان به فارسی یا انگلیسی جست‌وجو کنید. کنار هر نتیجه، نام کتاب و شمارهٔ صفحه را ببینید.</p>
          <div className="launch-actions">
          <a className="ref-promo" href="/vetref/">معرفی و دانلود VetRef Pro <ArrowLeft size={20}/></a>
          <a className="plan-link" href="/vetref/#plans">مقایسهٔ اشتراک‌ها</a>
          </div>
          <small>ویندوز ۱۰ و ۱۱ · نیازمند اشتراک · بدون کتاب همراه</small>
        </div>
        <ProductPreview home/>
      </div>
    </section>
    <ProductLinks/>
    <nav className="service-ribbon wrap" aria-label="خدمات پرکاربرد">
      <a href={recordsUrl}><FolderHeart size={22}/><span><strong>پرونده آنلاین</strong><small>روما، مانوک و میراکل</small></span><ChevronLeft size={17}/></a>
      <a href="/tools/"><Calculator size={22}/><span><strong>ابزارهای بالینی</strong><small>محاسبات کاربردی روزانه</small></span><ChevronLeft size={17}/></a>
      <a href="/account/"><PawPrint size={22}/><span><strong>حساب وتوپدیا</strong><small>ورود و عضویت در سایت</small></span><ChevronLeft size={17}/></a>
    </nav>
    <section className="hero">
      <div className="wrap launch-search">
        <div><h1>مرجع جامع دامپزشکی ایران</h1>
          <div className="frequent"><span>برای نمونه</span>{suggestions.map(q=><a key={q} href={searchURL(q)}>{q}</a>)}</div>
        </div>
        <SearchBox/>
        <img src="/fast/animals-420.webp" alt="" width="420" height="280" decoding="async"/>
      </div>
    </section>
    <div className="wrap home">
      <section className="audience-grid" aria-label="مسیرهای سریع وتوپدیا">
        <div className="audience-card professional">
          <h2><Stethoscope/> برای دامپزشک‌ها</h2>
          <a href="/calc/dose/">محاسبهٔ دوز دارو</a>
          <a href="/calc/infusion/">سرعت انفوزیون</a>
          <a href="/aftercare/">ساخت برگهٔ ویزیت</a>
        </div>
        <div className="audience-card pet-owner">
          <h2><PawPrint/> برای صاحبان حیوانات</h2>
          <a href={recordsUrl}>دیدن پرونده</a>
          <a href="/guides/">راهنمای نگهداری</a>
          <a href="https://vetyab.ir/map">پیدا کردن دامپزشک</a>
        </div>
      </section>
      <section>
        <SectionTitle title="دسترسی سریع" icon={LayoutGrid} link="/explore/" text="همه بخش‌ها"/>
        <div className="quick">
          {quick.map(([path,title,info,which])=><a href={at(path)} key={path} className={'quick-card '+which}>
            <div><h3>{title}</h3><p>{info}</p><ArrowLeft size={22} strokeWidth={1.9}/></div>
            <span className="art" aria-hidden="true"/>
          </a>)}
        </div>
      </section>
      <section className="collection">
        <SectionTitle title="منتخب دانشنامه" icon={BookOpen} link={['دام کوچک','دام بزرگ'].includes(category)?'/library/':'/articles/'+(category==='همه'?'':'?group='+category)} text="مشاهده همه">
          <div className="tabs">{choices.map(c=><button key={c} aria-pressed={c===category} onClick={()=>choose(c)}>{c}</button>)}</div>
        </SectionTitle>
        <div className="cards">{picks.map((item:Item)=><PhotoCard key={item.id} item={item}/>)}</div>
      </section>
      <section>
        <SectionTitle title="راهنمای نگهداری حیوانات" icon={PawPrint} link="/guides/" text="همهٔ راهنماها"/>
        <div className="guide-picks">{guidePicks.map(item=>
          <a href={at(item.id)} key={item.id}>
            <img loading="lazy" src={photo(item)} alt=""/>
            <strong>{item.species}</strong>
          </a>
        )}</div>
      </section>
      <section className="handout-band">
        <span className="big-qr"><ScanLine size={43}/></span><div><h2>راهنمای مراقبت بعد از ویزیت</h2>
          <p>راهنمای فارسی هر حیوان را روی گوشی صاحبش باز کنید. کافی است کد QR را اسکن کند.</p></div>
        <div className="care-actions"><a className="primary" href="/aftercare/">ساخت برگهٔ ویزیت<ChevronLeft size={17}/></a>
        <a className="textlink" href="/guides/">مرور {number(handouts.length)} راهنما</a></div>
      </section>
      <section>
        <SectionTitle title="خدمات دامپزشکی" icon={Stethoscope} link="/systems/" text="همه سامانه‌ها"/>
        <List items={['vetdose','map','uvb','hospitals'].map(k=>lookup.get('system/'+k)!)}/>
      </section>
    </div>
  </>
}
