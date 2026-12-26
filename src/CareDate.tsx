import {useState} from 'react'
import {number} from './catalog'
const months='فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' ')
const fmt=new Intl.DateTimeFormat('en-US-u-ca-persian',{timeZone:'Asia/Tehran',year:'numeric',month:'numeric',day:'numeric'})
function parts(iso:string){
 const fields=Object.fromEntries(fmt.formatToParts(new Date(iso+'T12:00:00Z')).map(x=>[x.type,Number(x.value)]))
 return [fields.year,fields.month,fields.day]
}
const starts=new Map<number,number>()
function first(y:number){
 if(!starts.has(y)){
   let timestamp=Date.UTC(y+621,2,18,12)
   for(let i=0;i<8;i++,timestamp+=86400000){
     const [yr,m,d]=parts(new Date(timestamp).toISOString().slice(0,10))
     if(yr===y&&m===1&&d===1){starts.set(y,timestamp);break}
   }
 }
 return starts.get(y)!
}
export function CareDate({label,name,initial,today,optional=false,future=false}:{label:string,name:string,initial?:string,today:string,optional?:boolean,future?:boolean}){
 const [[y,m,d],set]=useState(()=>parts(initial||today))
 const [enabled,enable]=useState(!optional||!!initial)
 const max=parts(today)[0]+(future?10:0)
 const days=m<=6?31:m<=11?30:(first(y+1)-first(y))/86400000-336
 const actual=Math.min(d,days)
 const offset=(m-1)*30+Math.min(6,m-1)+actual-1
 const iso=new Date(first(y)+offset*86400000).toISOString().slice(0,10)
 return <fieldset className="care-date"><legend>{label}</legend>
  {optional&&<label><input type="checkbox" checked={enabled} onChange={e=>enable(e.target.checked)}/>ثبت {label}</label>}
  <input type="hidden" name={name} value={enabled?iso:''}/>
  {enabled&&<div>
   <select aria-label={'روز '+label} value={actual} onChange={e=>set([y,m,+e.target.value])}>{Array.from({length:days},(_,i)=><option key={i} value={i+1}>{number(i+1)}</option>)}</select>
   <select aria-label={'ماه '+label} value={m} onChange={e=>set([y,+e.target.value,actual])}>{months.map((s,i)=><option key={s} value={i+1}>{s}</option>)}</select>
   <select aria-label={'سال '+label} value={y} onChange={e=>set([+e.target.value,m,actual])}>{Array.from({length:max-1279},(_,i)=><option key={i} value={max-i}>{number(max-i)}</option>)}</select>
  </div>}
 </fieldset>
}
