import {useContext, useEffect, useRef, useState} from 'react'
import {Bookmark, ChevronDown, Menu, Moon, Sun, X, Search} from 'lucide-react'
import {Saved,Brand} from './ui'
import {number} from './catalog'

const links=[
  {label:'خانه',to:''},
  {label:'دانشنامه',to:'articles',sub:[['مقالات فارسی','articles'],['اطلس گونه‌ها','species'],['راهنمای صاحب حیوان','guides'],['راهنماهای بالینی','library?group=راهنمای بالینی']]},
  {label:'بانک داروها',to:'drugs'},
  {label:'ابزارهای بالینی',to:'tools',sub:[['همه ابزارها','tools'],['محاسبه دوز دارو','calc/dose'],['سرعت انفوزیون','calc/infusion'],['تغییر وزن','calc/weight'],['تبدیل واحدها','calc/convert']]},
  {label:'کتابخانه',to:'library'},
  {label:'سامانه‌ها',to:'systems',sub:[['همه سامانه‌ها','systems'],['VetRef Pro','vetref']]},
  {label:'درباره وتوپدیا',to:'about'}
]
export function Header({path}:{path:string}){
  const [open,setOpen]=useState('')
  const [menu,toggle]=useState(false)
  const [dark,setDark]=useState(()=>document.documentElement.dataset.theme==='dark')
  const {ids}=useContext(Saved)
  const ref=useRef<HTMLElement>(null)
  function hide(){toggle(false);setOpen('')}
  useEffect(()=>{
    function away(e:PointerEvent){if(!ref.current?.contains(e.target as Node))hide()}
    function escape(e:KeyboardEvent){if(e.key==='Escape')hide()}
    window.addEventListener('pointerdown',away)
    window.addEventListener('keydown',escape)
    window.addEventListener('hashchange',hide)
    return ()=>{window.removeEventListener('pointerdown',away);window.removeEventListener('keydown',escape);window.removeEventListener('hashchange',hide)}
  },[])
  const switchDark=()=>{
    const val=dark?'light':'dark'
    document.documentElement.dataset.theme=val
    try{localStorage.setItem('vetopedia.theme',val)}catch{}
    setDark(!dark)
  }
  return <header ref={ref} className="masthead" onClick={e=>{if((e.target as Element).closest('a'))hide()}}>
    <div className="wrap head-inner">
      <button className="hamburger" aria-label="فهرست" aria-expanded={menu} onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button>
      <Brand/>
      <nav className={'navigation'+(menu?' visible':'')} aria-label="اصلی">
        {links.map(({to,label,sub})=>{
          const active=path===to||sub?.some(a=>a[1]===path)||to==='articles'&&/^(guide|article|species)\//.test(path)||to==='drugs'&&path.startsWith('drug/')||to==='library'&&path.startsWith('book/')
          return <div key={to} className={'navitem'+(active?' active':'')}>
            {sub?<button aria-expanded={open===to} onClick={()=>setOpen(open===to?'':to)}>{label}<ChevronDown size={15}/></button>:<a href={'#/'+to}>{label}</a>}
            {sub&&open===to&&<div className="sub">{sub.map(([text,url])=><a key={url} href={'#/'+url}>{text}</a>)}</div>}
          </div>
        })}
      </nav>
      <div className="actions">
        {path!==''&&path!=='search'&&<a href="#/search" aria-label="جست‌وجو" className="action-icon"><Search size={20}/></a>}
        <button className="action-icon" aria-label={dark?'حالت روشن':'حالت تیره'} onClick={switchDark}>{dark?<Sun size={21}/>:<Moon size={21}/>}</button>
        <a href="#/saved" className="primary" aria-label="نشان‌شده‌ها"><Bookmark size={18}/><span>نشان‌شده‌ها</span>{ids.length>0&&<b>{number(ids.length)}</b>}</a>
      </div>
    </div>
  </header>
}
export function Footer(){
  return <footer><div className="wrap footer-inner">
    <Brand/><div className="footer-copy">توسعه و گردآوری دکتر مهدیار رمزگویان<br/>استفادهٔ بالینی از منابع نیازمند بررسی دامپزشک است.</div>
    <nav><a href="#/about">درباره وتوپدیا</a><a href="#/credits">منابع تصاویر</a><a href="#/systems">سامانه‌ها</a><a href="#/explore">همه بخش‌ها</a></nav>
  </div></footer>
}
