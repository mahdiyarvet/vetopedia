import {useEffect, useState} from 'react'
import {ArrowLeft, BookOpen, Calculator, ChevronLeft, Compass, Globe2, LibraryBig, MapPin, PawPrint, Pill, Stethoscope, Sun, ScanLine, FileText} from 'lucide-react'
import {recordsUrl} from './records'
import {articles, lookup, number, handouts, references, at, photo, type Item} from './catalog'
import {PhotoCard, SearchBox, SectionTitle, List} from './ui'
import ProductPreview from './ProductPreview'
import {ProductLinks} from './ProductLanding'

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
 {to:'tools',icon:Calculator,title:'محاسبه‌گرها',info:'محاسبات کاربردی بالینی'},
 {to:'species',icon:PawPrint,title:'اطلس گونه‌ها',info:'مرور منابع بر اساس حیوان'},
 {to:'guides',icon:FileText,title:'راهنمای صاحب حیوان',info:number(handouts.length)+' فایل برای بعد از ویزیت'},
 {to:'library',icon:LibraryBig,title:'کتابخانه',info:'کتاب‌ها و دستورالعمل‌ها'},
 {to:'systems',icon:Globe2,title:'سامانه‌ها',info:'خدمات دامپزشکی و ارجاع'},
 {to:'search',icon:Compass,title:'جست‌وجوی سراسری',info:'همهٔ منابع وتوپدیا'}
]
export default function Home(){
  const [category,choose]=useState(choices[0])
  useEffect(()=>{document.title='وتوپدیا | مرجع جامع دامپزشکی ایران'},[])
  const picks=category==='همه'?featured:[...articles,...references].filter(a=>a.category===category||(category==='دام بزرگ'&&['اسب','دام سبک'].includes(a.category))).slice(0,4)
  return <>
    <section className="wrap home-start" aria-labelledby="home-title">
      <div className="home-find">
        <h1 id="home-title">مرجع جامع دامپزشکی ایران</h1>
        <p>نام بیماری، دارو یا حیوان را جست‌وجو کنید.</p>
        <SearchBox/>
      </div>
      <nav className="home-routes" aria-label="شروع بر اساس نیاز">
        <div><h2><Stethoscope size={19}/> برای دامپزشکان</h2><a href="/tools/">ابزارهای بالینی</a><a href="/library/">کتابخانه</a><a href="/aftercare/">برگهٔ ویزیت</a></div>
        <div><h2><PawPrint size={19}/> برای صاحبان حیوانات</h2><a href="/guides/">راهنمای مراقبت</a><a href="/vetyab/">پیدا کردن دامپزشک</a><a href={recordsUrl}>پرونده آنلاین</a></div>
      </nav>
    </section>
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
    <div className="wrap home">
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
        <List items={[lookup.get('system/uvb')!]}/>
      </section>
    </div>
  </>
}
