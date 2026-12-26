import {useEffect} from 'react'
import {BookOpen, Check, ChevronLeft, CircleHelp, Download, FilePlus2, Minus, MessageSquareText, Send, ShieldAlert, Tag} from 'lucide-react'
import {SectionTitle,CopyText} from './ui'
import './vetref.css'

// An empty value shows "به‌زودی" on the page.
const prices={base:'',pro:''}
const telegram='' // the seller's ID, without @

const download='https://app.vetopedia.ir/download'
const steps=[
  {icon:FilePlus2,title:'کتاب‌هایتان را اضافه کنید',text:'فایل PDF کتاب‌ها را از کامپیوترتان انتخاب کنید. برنامه آن‌ها را یک بار می‌خواند و از آن به بعد آماده است.'},
  {icon:MessageSquareText,title:'سؤالتان را بنویسید',text:'فارسی یا انگلیسی، همان‌طور که حرف می‌زنید. برنامه نام گونه و مشکل را به انگلیسی هم جست‌وجو می‌کند.'},
  {icon:BookOpen,title:'صفحهٔ کتاب را ببینید',text:'متن خود کتاب با نام کتاب و شمارهٔ صفحه می‌آید. با یک کلیک تصویر همان صفحه هم باز می‌شود.'}
]
const plans:{key:keyof typeof prices,name:string,line:string,has:string[],not?:string}[]=[
  {key:'base',name:'پایه',line:'جست‌وجو در متن کتاب‌ها',has:['تا ۵ گیگابایت کتاب','جست‌وجوی فارسی و انگلیسی، بدون اینترنت','پروندهٔ حیوان: مطالب هر گونه، دسته‌بندی‌شده','روی ۲ کامپیوتر'],not:'بدون پاسخ هوش مصنوعی'},
  {key:'pro',name:'حرفه‌ای',line:'جست‌وجو و پاسخ هوش مصنوعی',has:['همهٔ امکانات اشتراک پایه','تا ۱۰ گیگابایت کتاب','تا ۵۰ پاسخ هوش مصنوعی در هر ۳۰ روز','خلاصه از متن کتاب‌های خودتان، با شمارهٔ صفحه','روی ۲ کامپیوتر']}
]
const buying=[
  'در تلگرام پیام بدهید و بگویید کدام اشتراک را برای چه مدتی می‌خواهید.',
  'بعد از پرداخت، نام کاربری و رمز برایتان فرستاده می‌شود.',
  'برنامه را نصب کنید و با همان نام کاربری و رمز وارد شوید.'
]
const questions=[
  ['برنامه خودش کتاب دارد؟','نه. کتاب‌ها را خودتان اضافه می‌کنید و باید حق استفاده از آن‌ها را داشته باشید.'],
  ['کتاب‌هایم کجا نگه‌داری می‌شوند؟','روی کامپیوتر خودتان. جست‌وجو هم همان‌جا انجام می‌شود. فقط وقتی از هوش مصنوعی می‌پرسید، سؤال شما و بخش‌های مرتبط از متن کتاب برای آماده شدن پاسخ از راه اینترنت فرستاده می‌شود.'],
  ['همیشه اینترنت لازم است؟','برای ورود و پاسخ هوش مصنوعی بله، برای جست‌وجو نه. برنامه دست‌کم هر ۳۰ روز یک بار باید به اینترنت وصل شود تا اشتراک را بررسی کند.'],
  ['کتاب اسکن‌شده را هم می‌خواند؟','فعلاً نه. اگر بتوانید در فایل PDF متن را انتخاب و کپی کنید، برنامه آن را می‌خواند. صفحه‌ای که فقط عکس است جست‌وجو نمی‌شود.'],
  ['چرا ویندوز هنگام نصب هشدار می‌دهد؟','فایل نصب هنوز امضای دیجیتال ندارد و ویندوز برای چنین فایل‌هایی هشدار نشان می‌دهد. فایل را فقط از همین صفحه بگیرید.'],
  ['روی موبایل یا مک هم کار می‌کند؟','نه. فعلاً فقط روی ویندوز ۱۰ و ۱۱ (۶۴ بیتی) نصب می‌شود.']
]

export default function VetRef(){
  useEffect(()=>{document.title='VetRef Pro، جست‌وجو در کتاب‌های خودتان | وتوپدیا'},[])
  const toPlans=()=>document.getElementById('plans')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})
  return <div className="wrap page vetref">
    <nav className="crumb" aria-label="مسیر صفحه"><a href="#/">خانه</a><ChevronLeft size={15}/><a href="#/systems">سامانه‌ها</a><ChevronLeft size={15}/><span>VetRef Pro</span></nav>
    <section className="vr-top">
      <div>
        <div className="eyebrow">جست‌وجوی فارسی و انگلیسی برای دامپزشکان</div>
        <h1><bdi dir="ltr">VetRef Pro</bdi><br/>از سؤال فارسی تا صفحهٔ کتاب</h1>
        <p>«خرگوشم غذا نمی‌خوره» را جست‌وجو کنید. برنامه در فایل‌های PDF خودتان می‌گردد و متن مرتبط را با نام کتاب و شمارهٔ صفحه نشان می‌دهد.</p>
        <div className="buttons">
          <a className="primary" href={download} rel="noreferrer"><Download size={18}/>دانلود برای ویندوز</a>
          <button className="outline" onClick={toPlans}>مقایسهٔ اشتراک‌ها</button>
        </div>
        <small>۱۵۳ مگابایت · ویندوز ۱۰ و ۱۱ نسخهٔ ۶۴ بیتی · ورود نیازمند اشتراک است. کتاب همراه برنامه نیست.</small>
        <div className="vr-share"><CopyText value="https://vetopedia.ir/vetref/">کپی لینک برای کامپیوتر</CopyText></div>
      </div>
      <figure>
        {['light','dark'].map(look=><a key={look} className={'vr-'+look} href={`/vetref/search-${look}.webp`} target="_blank" rel="noreferrer">
          <img src={`/vetref/search-${look}.webp`} width="1680" height="1010" loading="lazy" alt="جست‌وجوی «خرگوشم غذا نمی‌خوره» در VetRef Pro و صفحه‌ای از کتاب که پیدا شده است"/></a>)}
        <figcaption>نمای واقعی برنامه با یک کتاب نمونه</figcaption>
      </figure>
    </section>

    <section className="subsection">
      <SectionTitle title="چطور کار می‌کند" icon={BookOpen}/>
      <ol className="vr-steps">{steps.map(({icon:Icon,title,text})=><li key={title}><span className="type-icon"><Icon size={24}/></span><h3>{title}</h3><p>{text}</p></li>)}</ol>
    </section>

    <section className="subsection" id="plans">
      <SectionTitle title="اشتراک‌ها" icon={Tag}/>
      <div className="vr-plans">{plans.map(p=><article key={p.key} className={'vr-'+p.key}>
        <h3>{p.name}</h3><p>{p.line}</p>
        <strong className={prices[p.key]?'':'soon'}>{prices[p.key]||'قیمت به‌زودی اعلام می‌شود'}</strong>
        <ul>{p.has.map(x=><li key={x}><Check size={18}/>{x}</li>)}{p.not&&<li className="not"><Minus size={18}/>{p.not}</li>}</ul>
      </article>)}</div>
      <div className="vr-buy">
        <div><h3>خرید اشتراک</h3><ol>{buying.map(x=><li key={x}>{x}</li>)}</ol>
          <p>تا ۷ روز کاری پس از خرید می‌توانید منصرف شوید و کل پول را پس بگیرید.</p></div>
        {telegram?<div className="vr-contact"><a className="primary" href={`https://t.me/${telegram}`} target="_blank" rel="noreferrer"><Send size={18}/>پیام در تلگرام</a><bdi>@{telegram}</bdi></div>:<span className="soon">آیدی تلگرام به‌زودی اعلام می‌شود</span>}
      </div>
    </section>

    <section className="subsection">
      <SectionTitle title="پرسش‌های رایج" icon={CircleHelp}/>
      <div className="vr-questions">{questions.map(([q,a])=><details key={q}><summary>{q}<ChevronLeft size={18}/></summary><p>{a}</p></details>)}</div>
    </section>
    <div className="warning vr-note"><ShieldAlert size={20}/><div>VetRef Pro ابزار پیدا کردن مطلب در کتاب است و جای نظر دامپزشک را نمی‌گیرد. دوز و پاسخ هوش مصنوعی را همیشه با صفحهٔ کتاب مقایسه کنید.</div></div>
    <p className="source">VetRef Pro نرم‌افزار آزاد با مجوز AGPL نسخهٔ ۳ است و کد آن از داخل برنامه، صفحهٔ «حساب»، گرفته می‌شود.</p>
  </div>
}
