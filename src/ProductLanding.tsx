import {ArrowLeft, ArrowUpLeft, BookOpen, Calculator, ChevronLeft, Hospital, MapPin, Clock, UserRound} from 'lucide-react'
import {useEffect, useState} from 'react'

const products = {
  vetdose: {
    name: 'وت‌دوز پرو', english: 'VetDose Pro', image: '/products/vetdose.webp',
    headline: 'محاسبهٔ دوز دارو و حجم سرنگ',
    description: 'با وارد کردن وزن حیوان، دوز و حجم سرنگ را بر اساس منابع دامپزشکی محاسبه کنید. ابزار محاسبهٔ انفوزیون مداوم (CRI) هم در دسترس دامپزشکان و دانشجویان است.',
    url: 'https://vetdosepro.ir/login', action: 'ورود به وت‌دوز پرو',
    secondary: 'قیمت اشتراک', secondaryUrl: 'https://vetdosepro.ir/pricing',
    heading: 'دسترسی به ابزارهای دارویی',
    features: [
      {icon: BookOpen, title: 'منابع فرمولاری', text: 'با منابع دارویی Plumb’s و BSAVA و روش کار محاسبه‌گر آشنا شوید.', url: 'https://vetdosepro.ir/dose-calculator', action: 'دربارهٔ محاسبه‌گر'},
      {icon: UserRound, title: 'حساب وت‌دوز پرو', text: 'اگر اولین بار است که از وت‌دوز استفاده می‌کنید، حساب کاربری خود را در سامانه بسازید.', url: 'https://vetdosepro.ir/register', action: 'ثبت‌نام در وت‌دوز'},
      {icon: Calculator, title: 'محاسبه‌گر وتوپدیا', text: 'اگر دوز تجویزشده را در اختیار دارید، از ابزار محاسبهٔ جداگانهٔ وتوپدیا استفاده کنید.', url: '/calc/dose/', action: 'باز کردن ابزار'},
    ],
    extra: [['محاسبهٔ سرعت انفوزیون','/calc/infusion/'],['جست‌وجو در کتاب‌ها با وت‌رف پرو','/vetref/']]
  },
  vetyab: {
    name: 'وت‌یاب', english: 'VetYab', image: '/products/vetyab.webp',
    headline: 'دامپزشک را برای ویزیت در خانه پیدا کنید',
    description: 'دامپزشک را روی نقشه انتخاب کنید یا برای روز و ساعت دلخواهتان درخواست ویزیت بفرستید. برای مراجعهٔ حضوری هم می‌توانید نشانی و تلفن مراکز تهران را ببینید.',
    url: 'https://vetyab.ir/map?intent=home_visit', action: 'انتخاب دامپزشک روی نقشه',
    secondary: 'درخواست ویزیت', secondaryUrl: 'https://vetyab.ir/request',
    heading: 'مراکز دامپزشکی تهران',
    features: [
      {icon: MapPin, title: 'کلینیک‌ها', text: 'نشانی و اطلاعات تماس کلینیک‌ها را برای مراجعه پیدا کنید.', url: 'https://vetyab.ir/clinics', action: 'فهرست کلینیک‌ها'},
      {icon: Hospital, title: 'بیمارستان‌ها', text: 'بیمارستان‌های دامپزشکی را بررسی کنید و پیش از حرکت تماس بگیرید.', url: 'https://vetyab.ir/hospitals', action: 'فهرست بیمارستان‌ها'},
      {icon: Clock, title: 'مراکز شبانه‌روزی', text: 'مراکز شبانه‌روزی را پیدا کنید و امکان پذیرش حیوانتان را تلفنی بپرسید.', url: 'https://vetyab.ir/emergency', action: 'مشاهدهٔ مراکز'},
    ],
    extra: [['ورود دامپزشکان','https://vetyab.ir/login?role=vet'],['دوره‌های عملی','https://vetyab.ir/courses'],['صفحهٔ اصلی وت‌یاب','https://vetyab.ir/']]
  },
}

export function ProductLinks(){
  return <div className="wrap product-links" aria-label="محصولات وتوپدیا">
    {(Object.keys(products) as (keyof typeof products)[]).map(id=>{
      const {name,headline,english,image}=products[id]
      return <a key={id} href={`/${id}/`} className={`product-link ${id}`}>
        <img src={image} alt="" width="150" height="150"/>
        <span><bdi dir="ltr">{english}</bdi><strong>{name}</strong><small>{headline}</small></span>
        <ArrowLeft size={20}/>
      </a>
    })}
  </div>
}


const animals = [
  ['cat','گربه'], ['dog','سگ'], ['horse','اسب'], ['bird','پرندگان'],
  ['rabbit','خرگوش'], ['chameleon','خزندگان'],
]

function DoseGallery(){
  const [active, select] = useState(0)
  return <div className="dose-gallery">
    <img src={`/products/${animals[active][0]}.webp`} alt={animals[active][1]}/>
    <div role="group" aria-label="تصاویر حیوانات در وت‌دوز پرو">
      {animals.map(([file,label],i)=><button key={file} aria-pressed={i===active}
        onClick={()=>select(i)}>{label}</button>)}
    </div>
  </div>
}

export default function ProductLanding({id}:{id:keyof typeof products}){
  const product=products[id]
  const {name,english,image,headline,description,url,action,features}=product
  useEffect(()=>{document.title=`${name} | وتوپدیا`},[name])
  return <div className={`wrap page product-landing ${id}`}>
    <nav className="crumb" aria-label="مسیر صفحه"><a href="/">خانه</a><ChevronLeft size={15}/><span>{name}</span></nav>
    <section className="product-hero">
      <div className="product-copy">
        <h1><img src={image} width="76" height="76" alt=""/><span>{name}<bdi dir="ltr">{english}</bdi></span></h1>
        <h2>{headline}</h2><p>{description}</p>
        <div className="product-actions">
          <a className="primary" href={url}>{action}<ArrowUpLeft size={18}/></a>
          <a href={product.secondaryUrl}>{product.secondary}<ArrowUpLeft size={16}/></a>
        </div>
      </div>
      {id==='vetdose'?<DoseGallery/>:<img className="visit-photo" src="/products/visit.jpg" alt="معاینهٔ گربه توسط دامپزشک در منزل"/>}
    </section>
    {id==='vetdose'&&<a className="dose-directory" href="/vetdose/drugs/">
      <BookOpen/><div><strong>بانک داروها</strong><span>جست‌وجوی نام فارسی، انگلیسی یا گروه دارویی</span></div><ArrowLeft/>
    </a>}
    <h2 className="product-heading">{product.heading}</h2>
    <div className="product-features">
      {features.map(({icon:FeatureIcon,title,text,url,action})=><a key={title} href={url}>
        <span className="product-icon"><FeatureIcon size={23}/></span>
        <h3>{title}</h3><p>{text}</p>
        <span className="textlink">{action}<ArrowLeft size={17}/></span>
      </a>)}
    </div>
    <nav className="product-extra" aria-label="دسترسی بیشتر">
      {product.extra.map(([label,href])=><a key={href} href={href}>{label}<ArrowLeft size={16}/></a>)}
    </nav>
  </div>
}
