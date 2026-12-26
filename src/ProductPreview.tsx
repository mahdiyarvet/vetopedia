import {useEffect,useState} from 'react'
import {Expand, Search, BookOpen, TextSearch, PanelsTopLeft} from 'lucide-react'

const views=[
  {label:'نمای کامل',info:'نمونهٔ واقعی جست‌وجو در یک کتاب آزمایشی',icon:PanelsTopLeft},
  {label:'پرسش',info:'پرسش فارسی و تشخیص گونه و موضوع را ببینید.',icon:Search},
  {label:'منبع',info:'نام کتاب و شمارهٔ صفحه کنار نتیجه آمده است.',icon:BookOpen},
  {label:'متن کتاب',info:'واژه‌های مرتبط در متن انگلیسی مشخص شده‌اند.',icon:TextSearch}
]
export default function ProductPreview({home=false}:{home?:boolean}){
  const [view,setView]=useState(0)
  const [dark,setDark]=useState(false)
  useEffect(()=>{
    const root=document.documentElement
    const sync=()=>setDark(root.dataset.theme==='dark')
    const observer=new MutationObserver(sync)
    observer.observe(root,{attributes:true,attributeFilter:['data-theme']})
    sync()
    return ()=>observer.disconnect()
  },[])
  const source=dark?'/vetref/search-dark.webp':'/vetref/search-light.webp'
  return <figure className="preview-tour" aria-label="پیش‌نمایش تعاملی VetRef Pro">
    <div className="preview-window">
      <div className="preview-bar">
        <span dir="ltr"><i/><i/><i/></span>
        <b dir="ltr">VetRef Pro</b>
        <a href={source} target="_blank" rel="noreferrer" aria-label="باز کردن تصویر در اندازهٔ اصلی" title="تصویر کامل"><Expand size={16}/></a>
      </div>
      <a className="preview-frame" data-view={view} href={home?'/vetref/':source}
        target={home?undefined:'_blank'} rel={home?undefined:'noreferrer'}
        aria-label={home?'معرفی و دانلود وت‌رف پرو':'باز کردن تصویر کامل'}>
        <img width="1680" height="1010" fetchPriority="high" src={source}
          alt="جست‌وجوی «خرگوشم غذا نمی‌خوره» و نتیجه در صفحهٔ دوم کتاب نمونهٔ Rabbit Handbook"/>
      </a>
    </div>
    <div className="preview-steps" role="group" aria-label="بزرگ‌نمایی بخش‌های برنامه">
      {views.map(({label,icon:Icon},i)=><button key={label} aria-pressed={i===view} onClick={()=>setView(i)}>
        <Icon size={16}/>{label}
      </button>)}
    </div>
    <figcaption aria-live="polite">{views[view].info}</figcaption>
  </figure>
}
