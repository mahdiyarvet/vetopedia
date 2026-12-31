import {Suspense, useState, useEffect} from 'react'
import {lookup, modernId} from './catalog'
import {Saved,Page} from './ui'
import {Header, Footer} from './Layout'
import Home from './Home'
import ProductLanding from './ProductLanding'
import {About, Browse, isCollection, Tools, Explore} from './Browse'
import {follow, here, type Place} from './navigate'
import {retryFailed} from './reading'
import {Credits, Detail, VetRef, Aftercare, Account} from './parts'
import {Member,useMembership} from './membership'
import './styles.css'
import './pages.css'
import './mobile.css'
import './showcase.css'

function Route({path,start}:Place){
  if(path==='')return <Home/>
  if(path==='account')return <Account/>
  if(path==='explore')return <Explore/>
  if(path==='about')return <About/>
  if(path==='credits')return <Credits/>
  if(path==='tools')return <Tools/>
  if(path==='vetdose/drugs')return <Browse path="drugs" start={start}/>
  if(path==='vetref')return <VetRef/>
  if(path==='vetdose'||path==='vetyab')return <ProductLanding id={path}/>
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
  const member=useMembership()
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
  const saved=member.user?member.user.saved.filter(id=>lookup.has(id)):ids
  async function toggle(id:string){
    if(!member.guest()){
      if(!member.checked||member.busy){tell('لطفاً کمی صبر کنید.');return}
      if(member.offline){tell('ارتباط با حساب برقرار نیست.');member.refresh();return}
    }
    const remove=saved.includes(id)
    if(member.user){
      try{
        await member.request('bookmark',{item:id,on:!remove})
        tell(remove?'نشانک حذف شد':'در حساب ذخیره شد')
      }catch(e){tell((e as Error).message)}
      return
    }
    const next=remove?ids.filter(x=>x!==id):[id,...ids]
    setSaved(next)
    try{
      localStorage.setItem('vetopedia.saved',JSON.stringify(next))
      tell(remove?'نشانک حذف شد':'به نشان‌شده‌ها اضافه شد')
    }catch{tell('نشانک فقط تا زمان بستن صفحه می‌ماند')}
  }
  return <Member.Provider value={member}><Saved.Provider value={{ids:saved,toggle,ready:ready&&(member.checked||member.guest())}}>
    <Header path={route.path}/>
    <main><Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Route {...route} key={route.key}/></Suspense></main>
    <Footer/>
    {message&&<div role="status" className="toast">{message}</div>}
  </Saved.Provider></Member.Provider>
}
