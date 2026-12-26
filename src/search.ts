import {catalogue, kinds, normalize, type Item} from './catalog.ts'

// Joining marks split words apart ("پرنده‌ها" -> "پرنده ها"), so endings arrive as words of their own.
const skip=new Set('و در از به با برای که این آن ان را است هست بود چرا چه چی چیه چیست کی چطور چگونه ایا یا تا هم یک یه می نمی نمیشه میشه میکنه نمیکنه ها های هایی ای ی ام ات اش شود شده کرد کردن کند کنم کنیم من داره دارد خیلی the of in and for a to'.split(' '))
// Spoken verb forms, as the articles write them
const spoken=new Map([['خوره','خورد'],['زنه','زند'],['کشه','کشد'],['ریزه','ریزد'],['خوابه','خوابد'],['لرزه','لرزد'],['لنگه','لنگد']])
function plain(word:string){
  const rest=word.replace(/^ن?می(?=.{3})/,'')
  return spoken.get(word)??spoken.get(rest)??(word.startsWith('نمی')&&rest.length>3?rest:word)
}
export function words(text:string){
  const all=normalize(text).split(' ').filter(Boolean).map(plain)
  const kept=all.filter(w=>!skip.has(w))
  return kept.length?kept:all
}
const groups=[
 ['عروس هلندی','کاکاتیل','cockatiel','nymphicus hollandicus'],['طوطی خاکستری','کاسکو','african grey'],
 ['پیتون توپی','بال پایتون','بال پیتون','ball python','python regius'],['بردد دراگون','اژدهای ریشو','bearded dragon'],
 ['خرگوش','rabbit'],['مرغ عشق','بادجریگار','budgie','budgerigar'],['مرغ مینا','mynah'],
 ['خوکچه هندی','خوکچه','guinea pig'],['مار ذرت','مار کورن','corn snake'],['همستر','hamster'],['فرت','راسو','ferret'],
 ['ایگوانا','iguana'],['قناری','canary'],['پرندگان','پرنده','bird'],['خزنده','خزندگان','reptile'],
 ['لاک پشت','لاکپشت','turtle','tortoise'],['گکو','gecko'],['طوطی','parrot'],['سگ','dog','canine'],
 ['گربه','cat','feline'],['اسب','horse','equine'],['گاو','cow','bovine','cattle'],
 ['واکسن','واکسیناسیون','vaccination','vaccine'],['دوز','دز','dose','dosage'],['سرم','مایع درمانی','انفوزیون','infusion','fluid therapy'],
 ['رادیولوژی','رادیوگرافی','xray'],['تغذیه','nutrition'],['کتاب','book'],['دارو','drug'],
 ['انروفلوکساسین','انرو فلوکساسین','enrofloxacin'],['ملوکسیکام','ملوکسیکم','meloxicam'],
 ['نارسایی کلیه','نارسایی کلیوی','بیماری کلیوی','ckd','renal failure','kidney disease'],['پاروو','پاروویروس','parvo','parvovirus'],
 ['تشنج','صرع','seizure','epilepsy'],['دیابت','diabetes'],['استفراغ','vomiting'],['اسهال','diarrhea'],['زخم','wound'],['غذا خورد','غذا نخوردن','بی اشتهایی','بی اشتها','anorexia'],['انگل','parasite'],
 ['نفس نفس زدن','نفس نفس','نفس زدن','تنگی نفس','نفس تنگی','تنفس با دهان باز','باز ماندن دهان','panting','dyspnea']
].map(set=>set.map(words))
// Advice on birds in general also answers a question about a parrot, only less closely
const wider=new Map([['پرنده','طوطی|مرغ عشق|عروس هلندی|طوطی خاکستری|قناری|مرغ مینا|کاسکو|سهره|فنچ'],['خزنده','ایگوانا|لاک پشت|گکو|پیتون توپی|بردد دراگون|مار ذرت|مار|مارمولک']]
  .flatMap(([wide,list])=>list.split('|').map(name=>[words(name).join(' '),wide] as const)))

type Entry={item:Item,names:string[][],glued:string[],title:Set<string>,key:Set<string>,info:Set<string>}
const entries=new Map<string,Entry>()
const vocabulary=new Set<string>()
for(const item of catalogue){
  const names=[item.title,item.species,item.subtitle].filter(Boolean).map(s=>words(s!))
  const entry={item,names,glued:names.map(n=>n.join('')),title:new Set(names.flat()),
    key:new Set([item.category,kinds[item.kind],...item.keys].flatMap(words)),info:new Set(words(item.info))}
  entries.set(item.id,entry)
  for(const set of [entry.title,entry.key,entry.info])for(const w of set)vocabulary.add(w)
}

/* The words inside the articles, fetched the first time somebody searches */
export type Bodies={articles:string[],words:Record<string,string>}
type Body=Map<string,Map<string,number>>
let body:Body|undefined
export function packBodies(texts:[id:string,text:string][]):Bodies{
  const found=new Map<string,Map<number,number>>()
  texts.forEach(([,text],n)=>{for(const w of words(text)){
    if(w.length<2||w.length>30||/^\d+$/.test(w))continue
    const row=found.get(w)??new Map<number,number>();row.set(n,(row.get(n)??0)+1);found.set(w,row)
  }})
  // "a.3f" lists article numbers in base 36; "!" marks an article that uses the word often
  return {articles:texts.map(t=>t[0]),words:Object.fromEntries([...found].map(([w,row])=>
    [w,[...row].map(([n,times])=>n.toString(36)+(times>3?'!':'')).join('.')]))}
}
export function useBodyWords(data:Bodies|undefined){
  body=data&&new Map(Object.entries(data.words).map(([w,list])=>[w,new Map(list.split('.').map(x=>
    [data.articles[parseInt(x,36)],x.endsWith('!')?3:1.5]))]))
}
let loading:Promise<boolean>|undefined
export function loadBodies(){
  return loading??=fetch('/search-words.json').then(r=>{if(!r.ok)throw Error(String(r.status));return r.json()})
    .then(data=>{useBodyWords(data);return true}).catch(()=>{loading=undefined;return false})
}

const known=(w:string)=>vocabulary.has(w)||!!body?.has(w)
function starts(w:string){
  if(w.length<2)return false
  for(const v of vocabulary)if(v.startsWith(w))return true
  if(body&&w.length>2)for(const v of body.keys())if(v.startsWith(w))return true
  return false
}
function near(a:string,b:string){ // one letter added, missing, changed or swapped
  if(Math.abs(a.length-b.length)>1)return false
  let i=0;while(i<a.length&&a[i]===b[i])i++
  const x=a.slice(i),y=b.slice(i)
  return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||(x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2))
}
type Term={exact:boolean,options:string[]}
function understand(w:string):Term{
  if(vocabulary.has(w))return {exact:true,options:[w]}
  if(!known(w)&&starts(w))return {exact:false,options:[w]}
  for(const ending of ['هایم','هام','های','مون','ها','یم','ام','اش','ات','م','ش','ت','ی','ه']){ // خرگوشم، طوطیم، پرندهها
    const stem=w.slice(0,-ending.length)
    if(known(w)){if(w.endsWith(ending)&&stem.length>2&&vocabulary.has(stem))return {exact:true,options:[w,stem]};continue}
    if(w.endsWith(ending)&&stem.length>2&&(known(stem)||starts(stem)))return {exact:known(stem),options:[stem]}
  }
  if(known(w))return {exact:true,options:[w]}
  const alike=w.length>4?[...vocabulary].filter(v=>v.length>3&&near(w,v)):[]
  return {exact:alike.length>0,options:alike.length?alike:[w]}
}
function termScore(entry:Entry,{exact,options}:Term,withBody:boolean){
  let best=0
  const id=entry.item.id
  for(const w of options){
    if(entry.title.has(w))return 10
    if(entry.key.has(w))best=Math.max(best,6)
    else if(entry.info.has(w))best=Math.max(best,3)
    if(withBody&&body)best=Math.max(best,body.get(w)?.get(id)??0)
    if(!exact&&best<7){
      const begins=(set:Set<string>)=>{for(const v of set)if(v.startsWith(w))return true;return false}
      if(begins(entry.title))best=7
      else if(best<4&&begins(entry.key))best=4
      else if(best<2&&begins(entry.info))best=2
      else if(!best&&withBody&&body&&w.length>2&&entry.item.kind==='article')
        for(const [v,row] of body)if(v.startsWith(w)&&row.has(id)){best=1;break}
    }
  }
  return best
}
// One idea in the question, with every way of writing it
type Idea={ways:Term[][],wide?:Term[]}
const fixed=(way:string[]):Term[]=>way.map(w=>({exact:true,options:[w]}))
function ideas(list:string[]):Idea[]{
  const out:Idea[]=[]
  for(let i=0;i<list.length;){
    let set:string[][]|undefined,length=1
    for(let n=Math.min(4,list.length-i);n&&!set;n--){
      const part=list.slice(i,i+n).join(' ')
      set=groups.find(g=>g.some(way=>way.join(' ')===part))
      if(set)length=n
    }
    const own=list.slice(i,i+length),term=set?undefined:understand(list[i])
    const wide=[own,...(set??[]),...(term?.exact?term.options.map(o=>[o]):[])].map(way=>wider.get(way.join(' '))).find(Boolean)
    out.push({ways:term?[[term]]:[own,...set!.filter(way=>way.join(' ')!==own.join(' '))].map(fixed),wide:wide?fixed([wide]):undefined})
    i+=length
  }
  return out
}
export type Found={items:Item[],near:boolean}
/** near: nothing holds every idea of the question, so these are the closest. */
export function find(question:string,items:Item[]=catalogue,withBody=true):Found{
  const list=words(question)
  if(!list.length)return {items,near:false}
  const phrase=list.join(''),asked=ideas([...list.filter((w,i)=>list.indexOf(w)===i||groups.some(g=>g.some(way=>way.join(' ')===w+' '+w)))])
  const joined=list.length===1&&phrase.length>3&&!known(phrase)
  const rows=items.map(item=>{
    const entry=entries.get(item.id)!
    const rate=(way:Term[])=>Math.min(...way.map(t=>termScore(entry,t,withBody)))
    const scores=asked.map(({ways,wide})=>Math.max(...ways.map((way,i)=>rate(way)*(i?.9:1)),wide&&asked.length>1?rate(wide)*.55:0))
    let bonus=0
    if(entry.glued.includes(phrase))bonus=100
    else if(asked.length===1&&asked[0].ways.some(way=>entry.glued.includes(way.map(t=>t.options[0]).join(''))))bonus=80
    else if(entry.names.some(n=>(n.join(' ')+' ').startsWith(list.join(' ')+' ')))bonus=12
    else if(joined&&entry.names.some(n=>n.some((_,i)=>n.slice(i).join('').startsWith(phrase))))bonus=12
    // Of two titles that hold every idea, the one that opens with them is about them
    if(scores.every(s=>s>=7)){
      const last=Math.max(...asked.map(({ways})=>Math.min(...ways.flatMap(way=>entry.names.map(n=>{
        const spot=Math.max(...way.map(t=>n.findIndex(v=>t.options.some(o=>t.exact?v===o:v.startsWith(o)))));return spot<0?99:spot})))))
      bonus+=10/(1+last)
    }
    return {item,scores,bonus}
  })
  // A word that few entries hold says more about the question than a common one
  const weight=asked.map((_,i)=>{const n=rows.filter(r=>r.scores[i]).length;return n?Math.log(1+items.length/n):0})
  const ranked=(from:typeof rows)=>from.map(r=>({...r,total:r.bonus+r.scores.reduce((sum,s,i)=>sum+s*weight[i],0)}))
    .sort((a,b)=>b.total-a.total).map(r=>r.item)
  const full=rows.filter(r=>r.bonus>0||r.scores.every(Boolean))
  const firm=full.filter(r=>r.bonus>0||r.scores.every(s=>s>=3)) // more than a passing mention
  if(full.length)return {items:ranked(firm.length>7?firm:full),near:false}
  const held=(r:typeof rows[number])=>r.scores.filter(Boolean).length
  const most=Math.max(0,...rows.map(held))
  return {items:most*2>=asked.length?ranked(rows.filter(r=>held(r)===most&&most>0)):[],near:true}
}
