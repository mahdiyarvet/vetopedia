import {createContext, useContext, useState, useEffect, useRef, useId, type ReactNode} from 'react'
import {ArrowLeft, Bookmark, Check, ChevronLeft, Copy, ExternalLink, FileText, LibraryBig, Globe2, PawPrint, Pill, Stethoscope, Calculator, Search, X, BookOpen, CornerDownLeft, ScanLine, Bird, type LucideIcon} from 'lucide-react'
import {type Item, type Kind, number, kinds, productResults, linkProps, photo, date, searchURL, at} from './catalog'
import {find, loadBodies} from './search'
import {go} from './navigate'
import {Syringe, Droplets, Scale, ArrowLeftRight} from 'lucide-react'

export const Saved = createContext<{ids:string[],toggle:(id:string)=>void,ready:boolean}>({ids:[],toggle:()=>{},ready:false})
export const symbols:Record<Kind,LucideIcon> = {drug:Pill,guide:FileText,book:LibraryBig,article:BookOpen,reference:Globe2,tool:Calculator,system:Stethoscope,species:PawPrint}
export function Save({item,label=false}:{item:Item,label?:boolean}){
  const {ids,toggle}=useContext(Saved)
  const on=ids.includes(item.id)
  const caption=on?'حذف از نشان‌شده‌ها':'نشان کردن'
  return <button className={'save'+(on?' marked':'')+(label?' with-label':'')} onClick={()=>toggle(item.id)}
    aria-pressed={on} title={caption} aria-label={caption+' '+item.title}><Bookmark size={19} fill={on?'currentColor':'none'}/>{label&&(on?'نشان شده':'نشان کردن')}</button>
}
export function Brand(){
  return <a className="brand" href="/" aria-label="وتوپدیا، خانه"><img width="50" height="50" src="/mark.svg" alt=""/><span>وتوپدیا<small>VETOPEDIA</small></span></a>
}
export function CopyText({value,children}:{value:string,children:ReactNode}){
  const [copied,status]=useState(false)
  useEffect(()=>{if(copied){const timer=setTimeout(()=>status(false),2500);return ()=>clearTimeout(timer)}},[copied])
  return <button className="outline" onClick={async()=>{
    try {await navigator.clipboard.writeText(value);status(true)}
    catch {window.prompt('برای کپی، متن را انتخاب کنید',value)}
  }}>{copied?<><Check size={18}/>کپی شد</>:<><Copy size={17}/>{children}</>}</button>
}
export function Page({title,desc,children,back,action,tab=title,narrow=false}:{title:string,tab?:string,desc?:string,children:ReactNode,back?:[string,string],action?:ReactNode,narrow?:boolean}){
  useEffect(()=>{document.title=tab+' | وتوپدیا'},[tab])
  return <div className={'wrap page'+(narrow?' narrow':'')}>
    <nav className="crumb" aria-label="مسیر صفحه"><a href="/">خانه</a><ChevronLeft size={15}/>{back&&<><a href={at(back[0])}>{back[1]}</a><ChevronLeft size={15}/></>}<span>{title}</span></nav>
    <div className="pagetitle"><div><h1 dir="auto">{title}</h1>{desc&&<p>{desc}</p>}</div>{action}</div>{children}
  </div>
}
export function SectionTitle({title,link,text,icon:Icon,children}:{title:string,link?:string,text?:string,icon:LucideIcon,children?:ReactNode}){
  return <div className="section-title"><h2><Icon size={25} strokeWidth={1.9}/>{title}</h2>{children}{link&&<a href={link}>{text}<ArrowLeft size={18}/></a>}</div>
}
export function PhotoCard({item,editorial=false}:{item:Item,editorial?:boolean}){
  return <article className={editorial?'photo-card editorial-card':'photo-card'} dir={editorial?'rtl':undefined}><a {...linkProps(item)}>
    <div className="photo"><img alt="" src={photo(item).replace(/^\/photos\/(bearded-dragon-2|rabbit-1)\.webp$/,'/fast/$1.webp')} loading="lazy" decoding="async" fetchPriority="low"/></div>
    <div className="caption"><div><span>{item.category}</span>{item.time?<time>{date(item.time)}</time>:<small dir="auto">{item.source}</small>}</div>
    <h3 dir={editorial?'rtl':'auto'}>{item.title}</h3></div>
  </a>{!editorial&&<Save item={item}/>}</article>
}
const serviceImages:Record<string,string> = {
  vetdose:'/products/vetdose.webp',
  vetyab:'/products/vetyab.webp',
  uvb:'/products/reptile-light.svg',
  exotics:'/products/exotics.svg',
}
const serviceIcons:Record<string,LucideIcon> = {
  xray:ScanLine,birds:Bird,
  'calc/dose':Syringe,'calc/infusion':Droplets,'calc/weight':Scale,'calc/convert':ArrowLeftRight,aftercare:FileText,
}

export function Result({item,compact=false}:{item:Item,compact?:boolean}){
  const Icon=symbols[item.kind]
  const external=!linkProps(item).href.startsWith('/')
  if(item.kind==='system'||compact){
    const key=item.url?.startsWith('https://vetyab.ir/')?'vetyab':item.id.replace(/^system\//,'')
    const logo=serviceImages[key]
    const ServiceIcon=serviceIcons[key]||Stethoscope
    return <article className={'result service-result'+(item.cover?' result-with-cover':'')} dir="rtl"><a {...linkProps(item)}>
      <span className={key==='vetref'?'service-mark vetref-mark':'service-mark'} aria-hidden="true">
        {item.cover?<img src={photo(item)} alt="" width="60" height="80" loading="lazy"/>:logo?<img src={logo} alt="" width="44" height="44" loading="lazy"/>:key==='vetref'?<><BookOpen size={26}/><Search className="vetref-mark-search" size={16}/></>:<ServiceIcon size={24}/>}
      </span>
      <div><h3>{key==='vetref'?<>وت‌رف پرو <bdi dir="ltr">VetRef Pro</bdi></>:item.title}</h3>
        <p>{key==='vetref'?<>جست‌وجو در کتاب‌های <bdi dir="ltr">PDF</bdi> و پیدا کردن نام کتاب و شمارهٔ صفحه.</>:key==='vetdose'?<>فرمولاری دامپزشکی بر پایهٔ <bdi dir="ltr">Plumb’s</bdi> و <bdi dir="ltr">BSAVA</bdi>، همراه با محاسبهٔ دوز.</>:item.info}</p></div>
      {external?<ExternalLink className="service-arrow" size={16}/>:<ChevronLeft className="service-arrow" size={18}/>}
    </a></article>
  }
  return <article className="result"><a {...linkProps(item)}>
    {(item.cover||item.picture)&&item.kind!=='reference'?<img alt="" loading="lazy" src={photo(item)}/>:<span className="type-icon"><Icon size={24}/></span>}
    <div><small>{kinds[item.kind]} · {item.kind==='reference'?item.topic:item.category}{item.pdf?' · PDF':''}</small>
    <h3 dir="auto">{item.title}{external&&<ExternalLink size={15}/>}</h3><p dir="auto">{item.subtitle||item.info}</p></div>
  </a><Save item={item}/></article>
}
export function List({items,empty,compact=false}:{items:Item[],empty?:ReactNode,compact?:boolean}){
  if(!items.length) return <div className="blank"><Search size={34}/>{empty||<><h3>نتیجه‌ای پیدا نشد</h3><p>نام کوتاه‌تر یا معادل انگلیسی را امتحان کنید.</p></>}</div>
  return <div className="results">{items.map(item=><Result item={item} key={item.id} compact={compact}/>)}</div>
}

export function SearchBox({popup=false}:{popup?:boolean}){
  const uid=useId()
  const [query,set]=useState('')
  const [focused,show]=useState(false)
  const [index,pick]=useState(-1)
  const field=useRef<HTMLInputElement>(null)
  const [,arrived]=useState(false)
  const {items:raw,near}=query.trim()?find(query):{items:[],near:false}
  const items=productResults(raw,query)
  const found=items.slice(0,5)
  const expanded=focused&&!!query.trim()
  const close=()=>{show(false);pick(-1)}
  useEffect(()=>{
    if(popup){field.current?.focus();return}
    const handler=(e:KeyboardEvent)=>{
      if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!(e.target instanceof HTMLInputElement)&&!(e.target instanceof HTMLTextAreaElement)&&!(e.target instanceof HTMLElement&&e.target.isContentEditable)&&!document.querySelector('dialog[open]')){
        e.preventDefault();field.current?.focus()
      }
    }
    window.addEventListener('keydown',handler)
    return ()=>window.removeEventListener('keydown',handler)
  },[popup])
  return <form className={'searchbox'+(focused?' focused':'')} role="search"
    onSubmit={e=>{e.preventDefault()
      if(!query.trim()){field.current?.focus();return}
      if(expanded&&index>=0&&found[index]){document.getElementById(uid+'opt'+index)?.click()}
      else go(searchURL(query))
      close()
    }}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget)) close()}}>
    <input ref={field} placeholder="جست‌وجوی دارو، بیماری، گونه یا ابزار..." value={query} dir="auto" role="combobox"
      aria-label="جست‌وجوی سراسری" aria-controls={expanded?uid:undefined} aria-expanded={expanded} aria-autocomplete="list" aria-activedescendant={index>=0?uid+'opt'+index:undefined}
      onFocus={()=>{show(true);loadBodies().then(arrived)}} onChange={e=>{set(e.target.value);show(true);pick(-1)}}
      onKeyDown={e=>{
        if(e.key==='Escape'){close();field.current?.blur()}
        if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();show(true);pick(i=>e.key==='ArrowDown'?Math.min(found.length-1,i+1):Math.max(-1,i-1))}
      }}/>
    {query?<button type="button" className="clear" aria-label="پاک کردن" onClick={()=>{set('');pick(-1);field.current?.focus()}}><X size={19}/></button>:<kbd>/</kbd>}
    <button className="go" aria-label="جست‌وجو"><Search size={24} strokeWidth={2.25}/></button>
    {expanded&&<div className="suggest" id={uid} role="listbox" aria-label="نتایج پیشنهادی">
      {found.map((item,i)=>{const Icon=symbols[item.kind];return <a key={item.id} id={uid+'opt'+i} role="option" aria-selected={i===index}
        {...linkProps(item)} onMouseDown={e=>e.preventDefault()} onClick={close}>
        <Icon size={17}/><span dir="auto">{item.title}</span><small>{kinds[item.kind]}</small></a>})}
      <a href={searchURL(query)} className="all" role="option" aria-selected={index===-1} onMouseDown={e=>e.preventDefault()}>
        <CornerDownLeft size={16}/>{found.length?'مشاهدهٔ '+number(items.length)+(near?' نتیجهٔ نزدیک':' نتیجه'):'نتیجه‌ای پیدا نشد · تغییر جست‌وجو'}</a>
    </div>}
  </form>
}

export function Filter({value,change,hint}:{value:string,change:(s:string)=>void,hint:string}){
  return <label className="filter"><Search size={21}/><input autoComplete="off" type="text" dir="auto" aria-label={hint} placeholder={hint} value={value}
    onChange={e=>change(e.target.value)}/>{value&&<button aria-label="پاک کردن جست‌وجو" onClick={()=>change('')}><X size={18}/></button>}</label>
}
export function More({total,shown,increase}:{total:number,shown:number,increase:()=>void}){
  return total>shown?<button className="outline loadmore" onClick={increase}>نمایش بیشتر ({number(total-shown)} مورد دیگر)</button>:null
}
