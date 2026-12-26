import {createContext,useEffect,useRef,useState} from 'react'

export type Entry={id:number,kind:'pet'|'task',title:string,detail:string,done:number,revision:number}
export type User={id:number,username:string,name:string,role:'vet'|'owner',created:number,saved:string[],entries:Entry[]}
type Reply={user:User|null,code?:string}
type Fields=Record<string,string|boolean|number>
const service=String(import.meta.env.VITE_MEMBERS_API||'').replace(/\/$/,'')
type Membership={enabled:boolean,user:User|null,checked:boolean,offline:boolean,busy:boolean,
 request:(route:string,data?:Fields)=>Promise<Reply>, refresh:()=>void}
export const Member=createContext<Membership>({enabled:false,user:null,checked:false,offline:false,busy:false,request:async()=>({user:null}),refresh:()=>{}})
export function useMembership():Membership{
 const [user,store]=useState<User|null>(null)
 const [checked,mark]=useState(!service)
 const [offline,disconnect]=useState(false)
 const [busy,wait]=useState(false)
 const sequence=useRef(0)
 const pending=useRef(false)
 async function request(route:string,data:Fields={}):Promise<Reply>{
   const write=route!=='session'
   if(!service||pending.current)throw Error('لطفاً کمی صبر کنید.')
   if(write){pending.current=true;wait(true)}
   const seq=++sequence.current
   try{
     const response=await fetch(service+'/'+route,{method:'POST',credentials:'include',cache:'no-store',
       signal:AbortSignal.timeout(15000),headers:{'Content-Type':'application/json','X-Vetopedia':'1'},
       body:JSON.stringify({...data,member:user?.id})})
     if(!response.headers.get('content-type')?.includes('application/json'))throw new TypeError()
     const result=await response.json()
     if(seq!==sequence.current)return {user:null}
     disconnect(false)
     if(!response.ok){
       if(response.status===401)store(null)
       throw Error(result.error||'عملیات انجام نشد.')
     }
     store(result.user)
     if(write){
       try{localStorage.setItem('vetopedia.changed',String(Date.now()))}catch{}
     }
     return result
   }catch(error){
     if(error instanceof TypeError||error instanceof DOMException||error instanceof SyntaxError){
       if(!write&&seq===sequence.current){disconnect(true);store(null)}
       throw Error('اتصال به سرویس عضویت برقرار نشد. دوباره تلاش کنید.')
     }
     throw error
   }finally{
     if(seq===sequence.current)mark(true)
     if(write){pending.current=false;wait(false)}
   }
 }
 function refresh(){if(service&&!pending.current)request('session').catch(()=>{})}
 useEffect(()=>{
   if(!service)return
   refresh()
   function sync(event:StorageEvent){if(event.key==='vetopedia.changed')refresh()}
   function visible(){if(!document.hidden)refresh()}
   window.addEventListener('storage',sync)
   window.addEventListener('online',refresh)
   document.addEventListener('visibilitychange',visible)
   return ()=>{
     window.removeEventListener('storage',sync)
     window.removeEventListener('online',refresh)
     document.removeEventListener('visibilitychange',visible)
   }
 },[])
 return {user,checked,busy,offline,enabled:!!service,request,refresh}
}
