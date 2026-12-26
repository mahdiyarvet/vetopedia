import {modernURL} from './catalog'

export type Place={path:string,start:URLSearchParams,key:number}
let count=0
export function here():Place{
  return {path:location.pathname.replace(/^\/|\/$/g,''),start:new URLSearchParams(location.search),key:++count}
}
export function go(url:string){
  history.pushState(null,'',url)
  dispatchEvent(new Event('vetopedia:go'))
  scrollTo(0,0)
}
/** Tells when the page should change. Links stay ordinary links; a plain click on one of ours skips the reload. */
export function follow(changed:()=>void){
  function click(e:MouseEvent){
    if(e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
    const a=(e.target as Element).closest?.('a')
    if(!a||a.target||a.hasAttribute('download')||!a.hasAttribute('href'))return
    const raw=a.getAttribute('href')!
    const url=new URL(raw.startsWith('#/')?modernURL(raw):raw,location.href)
    if(url.origin!==location.origin||url.hash||/\.\w+$/.test(url.pathname))return
    e.preventDefault()
    go(url.pathname+url.search)
  }
  // An old '#/...' address pasted into an open page
  const old=()=>{if(location.hash.startsWith('#/')){history.replaceState(null,'',modernURL(location.hash));changed()}}
  document.addEventListener('click',click)
  addEventListener('popstate',changed)
  addEventListener('vetopedia:go',changed)
  addEventListener('hashchange',old)
  return ()=>{
    document.removeEventListener('click',click)
    removeEventListener('popstate',changed)
    removeEventListener('vetopedia:go',changed)
    removeEventListener('hashchange',old)
  }
}
