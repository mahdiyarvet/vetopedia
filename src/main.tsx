import {lazy, Suspense, useState, useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {lookup} from './catalog'
import {Saved,Page} from './ui'
import {Header, Footer} from './Layout'
import Home from './Home'
import {About, Browse, isCollection, Tools, Explore} from './Browse'
import './styles.css'
import './pages.css'
import './mobile.css'
const Detail=lazy(()=>import('./Details'))
const Credits=lazy(()=>import('./Credits'))
const VetRef=lazy(()=>import('./VetRef'))

function routeInfo(){
  const [path,query]=location.hash.slice(2).split('?')
  return {path,start:new URLSearchParams(query),routeId:location.hash}
}
function Route({path,start}:ReturnType<typeof routeInfo>){
  if(path==='')return <Home/>
  if(path==='explore')return <Explore/>
  if(path==='about')return <About/>
  if(path==='credits')return <Credits/>
  if(path==='tools')return <Tools/>
  if(path==='vetref')return <VetRef/>
  if(path==='saved'||isCollection(path))return <Browse path={path} start={start}/>
  const item=lookup.get(path)
  if(item&&item.kind!=='reference'&&item.kind!=='system')return <Detail item={item}/>
  return <Page title="صفحه پیدا نشد"><a className="primary" href="#/">بازگشت به خانه</a></Page>
}
function readSaved(){
  try{
    const list:unknown=JSON.parse(localStorage.getItem('vetopedia.saved')||'[]')
    if(Array.isArray(list))return list.filter(id=>typeof id==='string'&&lookup.has(id)) as string[]
  }catch{}
  return []
}
try{if(localStorage.getItem('vetopedia.theme')==='dark')document.documentElement.dataset.theme='dark'}catch{}
function App(){
  const [route,navigate]=useState(routeInfo)
  const [ids,setSaved]=useState(readSaved)
  const [message,tell]=useState('')
  useEffect(()=>{
    const go=()=>{navigate(routeInfo());window.scrollTo(0,0)}
    const refresh=()=>setSaved(readSaved())
    window.addEventListener('hashchange',go)
    window.addEventListener('storage',refresh)
    return ()=>{window.removeEventListener('hashchange',go);window.removeEventListener('storage',refresh)}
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
  return <Saved.Provider value={{ids,toggle}}>
    <Header path={route.path}/>
    <main><Suspense fallback={<div className="wrap page">در حال بارگذاری…</div>}><Route key={route.routeId} {...route}/></Suspense></main>
    <Footer/>
    {message&&<div role="status" className="toast">{message}</div>}
  </Saved.Provider>
}
createRoot(document.getElementById('root')!).render(<App/>)

