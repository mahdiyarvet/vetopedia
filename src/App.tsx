import {Suspense, useState, useEffect} from 'react'
import {lookup, modernId} from './catalog'
import {Saved,Page} from './ui'
import {Header, Footer} from './Layout'
import Home from './Home'
import {About, Browse, isCollection, Tools, Explore} from './Browse'
import {follow, here, type Place} from './navigate'
import {retryFailed} from './reading'
import {Credits, Detail, VetRef, Aftercare} from './parts'
import './styles.css'
import './pages.css'
import './mobile.css'

function Route({path,start}:Place){
  if(path==='')return <Home/>
  if(path==='explore')return <Explore/>
  if(path==='about')return <About/>
  if(path==='credits')return <Credits/>
  if(path==='tools')return <Tools/>
  if(path==='vetref')return <VetRef/>
  if(path==='aftercare')return <Aftercare initial={start.get('animal')||''}/>
  if(path==='saved'||isCollection(path))return <Browse path={path} start={start}/>
  const item=lookup.get(path)
  if(item&&item.kind!=='reference'&&item.kind!=='system')return <Detail item={item}/>
  return <Page title="صفحه پیدا نشد"><a className="primary" href="/">بازگشت به خانه</a></Page>
}
function readSaved(){
  try{
    const list:unknown=JSON.parse(localStorage.getItem('vetopedia.saved')||'[]')
    if(Array.isArray(list))return [...new Set(list.filter(id=>typeof id==='string').map(modernId))].filter(id=>lookup.has(id))
  }catch{}
  return []
}
/** The first render must equal the prepared HTML, so what only this browser knows (query, bookmarks) follows after it. */
export default function App({path}:{path:string}){
  const [route,navigate]=useState<Place>({path,start:new URLSearchParams(),key:0})
  const [ids,setSaved]=useState<string[]>([])
  const [ready,setReady]=useState(false)
  const [message,tell]=useState('')
  useEffect(()=>{
    const refresh=()=>setSaved(readSaved())
    refresh()
    setReady(true)
    if(location.search||history.state)navigate(here())
    const leave=follow(()=>{retryFailed();navigate(here())})
    addEventListener('storage',refresh)
    return ()=>{leave();removeEventListener('storage',refresh)}
  },[])
  useEffect(()=>{if(message){const t=setTimeout(()=>tell(''),2300);return ()=>clearTimeout(t)}},[message])
  function toggle(id:string){
    const remove=ids.includes(id)
    const next=remove?ids.filter(x=>x!==id):[id,...ids]
    setSaved(next)
    try{
      localStorage.setItem('vetopedia.saved',JSON.stringify(next))
      tell(remove?'نشانک حذف شد':'به نشان‌شده‌ها اضافه شد')
    }catch{tell('نشانک فقط تا زمان بستن صفحه می‌ماند')}
  }
  return <Saved.Provider value={{ids,toggle,ready}}>
    <Header path={route.path}/>
    <main><Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Route {...route} key={route.key}/></Suspense></main>
    <Footer/>
    {message&&<div role="status" className="toast">{message}</div>}
  </Saved.Provider>
}
