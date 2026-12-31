import {useContext, useEffect, useRef, useState} from 'react'
import {flushSync} from 'react-dom'
import {Bookmark, ChevronDown, Menu, Moon, Sun, X, Search, House, Stethoscope, LibraryBig, ArrowLeft} from 'lucide-react'
import {Saved,Brand,SearchBox} from './ui'
import {number,at} from './catalog'
import {recordsUrl} from './records'
import {Member} from './membership'
import {UserRound} from 'lucide-react'

const links=[
  {label:'خانه',to:''},
  {label:'VetRef Pro',to:'vetref'},
  {label:'وت‌دوز پرو',to:'vetdose'},
  {label:'وت‌یاب',to:'vetyab'},
  {label:'دانشنامه',to:'articles',sub:[['مقالات فارسی','articles'],['اطلس گونه‌ها','species'],['راهنمای صاحب حیوان','guides'],['راهنماهای بالینی','library?group=راهنمای بالینی']]},
  {label:'ابزارهای بالینی',to:'tools',sub:[['همه ابزارها','tools'],['برگهٔ پس از ویزیت','aftercare'],['محاسبه دوز دارو','calc/dose'],['سرعت انفوزیون','calc/infusion'],['تغییر وزن','calc/weight'],['تبدیل واحدها','calc/convert']]},
  {label:'کتابخانه',to:'library'},
  {label:'سامانه‌ها',to:'systems'},
  {label:'درباره من',to:'about'}
]
export function Header({path}:{path:string}){
  const {user,enabled}=useContext(Member)
  const dialog=useRef<HTMLDialogElement>(null)
  const [searching,setSearching]=useState(false)
  function quickSearch(){
    hide()
    flushSync(()=>setSearching(true))
    dialog.current?.showModal()
    dialog.current?.querySelector('input')?.focus()
  }
  useEffect(()=>{
    const shortcut=(e:KeyboardEvent)=>{
      if(e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey)){
        e.preventDefault()
        if(dialog.current?.open)dialog.current.close()
        else quickSearch()
      }
    }
    const done=()=>dialog.current?.close()
    window.addEventListener('keydown',shortcut)
    window.addEventListener('vetopedia:go',done)
    window.addEventListener('popstate',done)
    return ()=>{
      window.removeEventListener('keydown',shortcut)
      window.removeEventListener('vetopedia:go',done)
      window.removeEventListener('popstate',done)
    }
  },[])
  const [open,setOpen]=useState('')
  const [menu,toggle]=useState(false)
  const [dark,setDark]=useState(false)
  const {ids}=useContext(Saved)
  const ref=useRef<HTMLElement>(null)
  function hide(){toggle(false);setOpen('')}
  useEffect(()=>{
    function away(e:PointerEvent){if(!ref.current?.contains(e.target as Node))hide()}
    function escape(e:KeyboardEvent){if(e.key==='Escape')hide()}
    window.addEventListener('pointerdown',away)
    window.addEventListener('keydown',escape)
    return ()=>{window.removeEventListener('pointerdown',away);window.removeEventListener('keydown',escape)}
  },[])
  useEffect(()=>setDark(document.documentElement.dataset.theme==='dark'),[])
  useEffect(hide,[path])
  const switchDark=()=>{
    const val=dark?'light':'dark'
    document.documentElement.dataset.theme=val
    try{localStorage.setItem('vetopedia.theme',val)}catch{}
    setDark(!dark)
  }
  return <><header ref={ref} className="masthead" onClick={e=>{if((e.target as Element).closest('a'))hide()}}>
    <div className="wrap head-inner">
      <button className="hamburger" aria-label="فهرست" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button>
      <Brand/>
      <nav className={'navigation'+(menu?' visible':'')} aria-label="اصلی">
        {links.map(({to,label,sub})=>{
          const active=path===to||sub?.some(a=>a[1]===path)||to==='articles'&&/^(guide|article|species)\//.test(path)||to==='vetdose'&&(path.startsWith('drug')||path==='vetdose/drugs')||to==='library'&&path.startsWith('book/')
          return <div key={to} className={'navitem'+(active?' active':'')}>
            {sub?<button aria-expanded={open===to} onClick={()=>setOpen(open===to?'':to)}>{label}<ChevronDown size={15}/></button>:<a href={at(to)}>{label}</a>}
            {sub&&open===to&&<div className="sub">{sub.map(([text,url])=><a key={url} href={at(url)}>{text}</a>)}</div>}
          </div>
        })}
        <div className="navitem"><a href={recordsUrl}>پرونده آنلاین</a></div>
      </nav>
      <div className="actions">
        <button className="action-icon search-action" onClick={quickSearch} title="جست‌وجوی سریع (Ctrl + K)" aria-label="جست‌وجوی سریع"><Search size={20}/></button>
        <button className="action-icon" aria-label={dark?'حالت روشن':'حالت تیره'} onClick={switchDark}>{dark?<Sun size={21}/>:<Moon size={21}/>}</button>
        <a href="/saved/" className={enabled?'action-icon head-saved':'primary'} aria-label="نشان‌شده‌ها" title="نشان‌شده‌ها"><Bookmark size={18}/>{!enabled&&<span>نشان‌شده‌ها</span>}{ids.length>0&&<b>{number(ids.length)}</b>}</a>
        {enabled&&<a href="/account/" className="primary member-access" aria-label={user?'پنل من':'ورود و ثبت‌نام'}><UserRound size={18}/><span>{user?'پنل من':'ورود و ثبت‌نام'}</span></a>}
      </div>
    </div>
  </header>
  <nav className="pocket" aria-label="میان‌برهای موبایل">
    <a href="/" aria-current={!path?'page':undefined}><House/>خانه</a>
    <a href="/tools/" aria-current={/^(tools|calc|aftercare)/.test(path)?'page':undefined}><Stethoscope/>ابزارها</a>
    <button onClick={quickSearch}><Search/>جست‌وجو</button>
    <a href="/vetref/" aria-current={path==='vetref'?'page':undefined}><LibraryBig/>VetRef Pro</a>
    <a href="/saved/" aria-current={path==='saved'?'page':undefined}><Bookmark/>نشان‌ها</a>
  </nav>
  <dialog ref={dialog} className="quick-dialog" aria-label="جست‌وجوی سریع" onClose={()=>setSearching(false)}
    onClick={e=>{if(e.target===dialog.current||(e.target as Element).closest('a'))dialog.current?.close()}}>
    <div><div className="quick-title"><strong>جست‌وجو در وتوپدیا</strong><button onClick={()=>dialog.current?.close()} aria-label="بستن"><X size={20}/></button></div>
    {searching&&<SearchBox popup/>}
    <div className="jump-links">{[['vetref','VetRef Pro'],['calc/dose','محاسبه دوز'],['species','اطلس گونه‌ها'],['aftercare','برگهٔ ویزیت']].map(([to,title])=>
      <a key={to} href={at(to)}>{title}<ArrowLeft size={15}/></a>)}</div>
    <a className="textlink" href="/search/">جست‌وجو با فیلتر دسته‌بندی<ArrowLeft size={16}/></a></div>
  </dialog></>
}
export function Footer(){
  return <footer><div className="wrap footer-inner">
    <Brand/><div className="footer-copy">توسعه و گردآوری دکتر مهدیار رمزگویان<br/>استفادهٔ بالینی از منابع نیازمند بررسی دامپزشک است.</div>
    <nav><a href="/about/">درباره وتوپدیا و دکتر مهدیار رمزگویان</a><a href="/credits/">منابع تصاویر</a><a href="/systems/">سامانه‌ها</a><a href="/explore/">همه بخش‌ها</a></nav>
  </div></footer>
}
