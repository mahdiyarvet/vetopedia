import {ArrowLeft, BookOpen, Calculator, ChevronLeft, GraduationCap, Hospital, MapPin, Pill, ShieldCheck} from 'lucide-react'
import {useEffect} from 'react'

export const products = {
  vetdose: {
    name: 'وت‌دوز پرو', english: 'VetDose Pro', url: 'https://vetdosepro.ir/',
    headline: 'فرمولاری دامپزشکی و محاسبات دارویی',
    description: 'اطلاعات دارویی را در فرمولاری پیدا کنید و محاسبات مربوط به نسخه را در همان سامانه انجام دهید.',
    image: '/fast/rabbit-1.webp', icon: Pill,
    features: [
      {icon: BookOpen, title: 'فرمولاری دامپزشکی', text: 'اطلاعات دارویی بر پایهٔ منابعی مانند Plumb’s و BSAVA.', url: 'https://vetdosepro.ir/', action: 'رفتن به وت‌دوز پرو'},
      {icon: Calculator, title: 'محاسبات دارویی', text: 'برای محاسبه بر اساس دوز تجویزشده، ابزار محاسبهٔ وتوپدیا هم در دسترس است.', url: '/calc/dose/', action: 'محاسبه‌گر وتوپدیا'},
      {icon: ShieldCheck, title: 'دسترسی با حساب کاربری', text: 'برای استفاده از امکانات سامانه با حساب وت‌دوز پرو وارد شوید.', url: 'https://vetdosepro.ir/', action: 'باز کردن سامانه'},
    ],
  },
  vetyab: {
    name: 'وت‌یاب', english: 'VetYab', url: 'https://vetyab.ir/',
    headline: 'پیدا کردن دامپزشک و مرکز دامپزشکی',
    description: 'دامپزشکان و مراکز ارائه‌دهندهٔ خدمات را روی نقشه پیدا کنید و اطلاعات هر مرکز را برای مراجعه بررسی کنید.',
    image: '/fast/bearded-dragon-2.webp', icon: MapPin,
    features: [
      {icon: MapPin, title: 'نقشهٔ دامپزشکان', text: 'دامپزشکان و مراکز را بر اساس موقعیت پیدا کنید.', url: 'https://vetyab.ir/map', action: 'دیدن نقشه'},
      {icon: Hospital, title: 'بیمارستان‌های تهران', text: 'فهرست بیمارستان‌ها و مراکز شبانه‌روزی تهران را ببینید.', url: 'https://vetyab.ir/hospitals', action: 'مشاهدهٔ مراکز'},
      {icon: GraduationCap, title: 'دوره‌های عملی', text: 'دوره‌های عملی مناسب دانشجویان دامپزشکی را پیدا کنید.', url: 'https://vetyab.ir/courses', action: 'دیدن دوره‌ها'},
    ],
  },
}

export function ProductLinks(){
  return <div className="wrap product-links" aria-label="محصولات وتوپدیا">
    {(Object.keys(products) as (keyof typeof products)[]).map(id=>{
      const {name,headline,english,image}=products[id]
      return <a key={id} href={`/${id}/`} className={`product-link ${id}`}>
        <img src={image} alt="" width="150" height="134"/>
        <span><bdi dir="ltr">{english}</bdi><strong>{name}</strong><small>{headline}</small></span>
        <ArrowLeft size={20}/>
      </a>
    })}
  </div>
}

export default function ProductLanding({id}:{id:keyof typeof products}){
  const {name,english,url,headline,description,image,icon:Icon,features}=products[id]
  useEffect(()=>{document.title=`${name} | وتوپدیا`},[name])
  return <div className={`wrap page product-landing ${id}`}>
    <nav className="crumb" aria-label="مسیر صفحه"><a href="/">خانه</a><ChevronLeft size={15}/><span>{name}</span></nav>
    <section className="product-hero">
      <div className="product-copy">
        <span className="product-icon"><Icon size={24}/></span>
        <h1>{name}<bdi dir="ltr">{english}</bdi></h1>
        <h2>{headline}</h2><p>{description}</p>
        <a className="primary" href={url}>ورود به {name}<ArrowLeft size={18}/></a>
      </div>
      <img src={image} alt="" decoding="async" fetchPriority="high"/>
    </section>
    <div className="product-features" aria-label={`امکانات ${name}`}>
      {features.map(({icon:FeatureIcon,title,text,url,action})=><section key={title}>
        <span className="product-icon"><FeatureIcon size={21}/></span>
        <h3>{title}</h3><p>{text}</p>
        <a className="textlink" href={url}>{action}<ArrowLeft size={17}/></a>
      </section>)}
    </div>
  </div>
}
