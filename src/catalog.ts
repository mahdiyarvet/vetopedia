import articlePhotos from './data/articlePhotos.json' with { type: 'json' }
import rawLibrary from './data/library.json' with { type: 'json' }
import rawDrugs from './data/drugs.json' with { type: 'json' }
import {international} from './references.ts'

export const origin = 'https://exoticsbymahdiyar.ir'
export const kinds = {
  article:'مقاله', drug:'واژه‌نامه دارویی', guide:'راهنمای مراقبت', book:'کتاب',
  reference:'راهنمای بالینی', tool:'ابزار بالینی', system:'سامانه', species:'گونه'
}
export type Kind = keyof typeof kinds
export type Item = {
  id:string, kind:Kind, title:string, info:string, category:string, keys:string[], topic?:string,
  cover?:string, picture?:string, url?:string, time?:number, subtitle?:string, groups?:string[],
  species?:string, pdf?:string, source?:string
}
export const number = (n:number) => n.toLocaleString('fa-IR')
export const date = (n:number) => new Date(n).toLocaleDateString('fa-IR',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Tehran'})
// 'drugs?group=x' -> '/drugs/?group=x'. GitHub Pages serves every page as a folder, hence the closing slash.
export const at = (page:string) => {
  const [path,query] = page.split('?')
  return (path?'/'+path+'/':'/') + (query?'?'+query:'')
}
export const searchURL = (s:string) => at('search?q=' + encodeURIComponent(s.trim()))
export const slug = (s:string) => s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
// Links and bookmarks made before pages had their own address: '#/drug/Vitamin%20E'
export const modernId = (id:string) => {
  if(!id.startsWith('drug/'))return id
  try{return 'drug/'+slug(decodeURIComponent(id.slice(5)))}catch{return id}
}
export const modernURL = (hash:string) => {
  const [path,query] = hash.replace(/^#?\/?/,'').split('?')
  return at(modernId(path.replace(/\/$/,''))+(query?'?'+query:''))
}
export const normalize = (s:string) => s.normalize('NFKC').toLowerCase()
  .replace(/[أإآ]/g,'ا').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ۀة]/g,'ه')
  .replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
  .replace(/[\u064b-\u065f\u0670ـ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const articleImages:Record<string,string>=articlePhotos
const library:Item[] = rawLibrary.map(entry=>{
  const slug = entry.url.split('/').pop()!
  const isGuide = entry.kind==='guide'
  const name = slug.replace(/^care-guide-/,'')
  const pic = entry.image.split('/').pop()!
  return {
    id:isGuide?'guide/'+name:entry.kind+'/'+slug, title:entry.title.replace(' (PDF)',''), info:entry.description,
    category:entry.category==='پستانداران'?'پستانداران کوچک':entry.category,
    cover:entry.kind==='book'?pic:undefined,
    topic:entry.kind==='article'?pic.replace(/-\d+\.jpg$/,''):undefined,
    kind:entry.kind as Kind, picture:entry.kind==='article'?articleImages[slug]:pic.endsWith('.jpg')?pic.replace('.jpg','.webp'):undefined,
    time:entry.timestamp, keys:[...entry.keywords,name], url:origin+entry.url+'/', source:'اگزوتیک با مهدیار',
    species:entry.species, pdf:isGuide?slug+'.pdf':undefined,
    subtitle:isGuide?name.replaceAll('-',' ').replace(/\b[a-z]/g,c=>c.toUpperCase()):undefined
  }
})
export const articles=library.filter(x=>x.kind==='article').sort((a,b)=>b.time!-a.time!)
export const handouts=library.filter(x=>x.kind==='guide').sort((a,b)=>a.species!.localeCompare(b.species!,'fa'))
export const books=library.filter(x=>x.kind==='book')
export const glossary:Item[]=rawDrugs.map(x=>({
  id:'drug/'+slug(x.en),kind:'drug',title:x.fa,subtitle:x.en,category:x.groups[0],groups:x.groups,
  info:x.groups.join('، '),keys:[...x.groups,...x.aliases],source:'Vet Hospital'
}))

export const calculators:Item[] = [
  ['dose','محاسبه دوز دارو','مقدار دارو و حجم محلول را با وزن، دوز تجویزشده و غلظت به دست آورید.','تجویز مقدار دوز دارو mg kg ml'],
  ['infusion','سرعت انفوزیون','حجم و مدت تزریق را به میلی‌لیتر در ساعت و قطره در دقیقه تبدیل کنید.','سرم مایعات مایع درمانی fluid drip'],
  ['weight','تغییر وزن','اختلاف وزن بین دو ویزیت را به گرم و درصد محاسبه کنید.','وزن کشی کاهش افزایش weight'],
  ['convert','تبدیل واحدها','واحدهای جرم، حجم و دما را به هم تبدیل کنید.','وزن گرم کیلوگرم میلی لیتر دما فارنهایت سانتیگراد units']
].map(([key,title,info,terms])=>({id:'calc/'+key,kind:'tool',title,info,category:'محاسبه‌گر',keys:[terms]}))

const portals = [
  ['vetdose','وت‌دوز پرو','فرمولاری دامپزشکی و محاسبات دارویی بر پایهٔ Plumb’s و BSAVA برای کاربران دارای حساب.','/vetdose/','VetDose Pro','ابزار بالینی','محاسبه دوز دارو'],
  ['uvb','نور و حرارت خزندگان','محاسبه‌گر نور فرابنفش و گرمای تراریوم با فهرست لامپ‌های بازار ایران.',origin+'/tools/reptile-lighting/','Exoticsbymahdiyar','ابزار بالینی','UVB UVA ایگوانا نور خزنده نور'],
  ['xray','رادیولوژی دامپزشکی','ابزار کمکی تحلیل رادیوگرافی با هوش مصنوعی. تفسیر نهایی با دامپزشک است.','https://mahdiyarvet.pythonanywhere.com/xray','VetXray Pro','ابزار بالینی','تصویربرداری عکس رادیولوژی'],
  ['vetref','VetRef Pro، جست‌وجو در کتاب‌های خودتان','برنامهٔ ویندوز برای پیدا کردن مطلب در کتاب‌های PDF خودتان، با نام کتاب و شمارهٔ صفحه.','/vetref/','VetRef Pro','ابزار بالینی','رفرنس جستجو کتاب منابع دانلود نرم‌افزار ویندوز'],
  ['map','نقشه دامپزشکان','جست‌وجوی دامپزشکان و مراکز ارائه‌دهندهٔ خدمات روی نقشهٔ وت‌یاب.','https://vetyab.ir/map','وت‌یاب','ارجاع','ویزیت در محل کلینیک تهران ارجاع دامپزشک'],
  ['hospitals','بیمارستان‌های تهران','فهرست بیمارستان‌های دامپزشکی و مراکز شبانه‌روزی تهران. پیش از ارجاع تلفنی هماهنگ کنید.','https://vetyab.ir/hospitals','وت‌یاب','ارجاع','اورژانس شبانه روزی'],
  ['courses','دوره‌های عملی','جست‌وجوی دوره‌های عملی ویژهٔ دانشجویان دامپزشکی در وت‌یاب.','https://vetyab.ir/courses','وت‌یاب','آموزش','دانشگاه کارآموزی'],
  ['exotics','اگزوتیک با مهدیار','مقالات فارسی، کتابخانه، راهنمای حیوانات اگزوتیک و نوبت ویزیت.',origin+'/','Exoticsbymahdiyar','آموزش','پرندگان خزندگان'],
  ['birds','باغ پرندگان تهران','ورود کارکنان مجاز به بخش‌های کلینیک و قرنطینهٔ باغ پرندگان تهران.','https://tehranbirdgarden.ir/','باغ پرندگان تهران','سازمانی','درمانگاه قرنطینه'],
  ['vetyab','وت‌یاب','خدمات ویزیت در محل و ورود همکاران دامپزشک.','/vetyab/','Vetyab','ارجاع','دامپزشک ویزیت نقشه تهران کلینیک بیمارستان شبانه روزی دوره عملی'],
]
const allSystems:Item[]=portals.map(([key,title,info,url,source,category,terms])=>({
  id:'system/'+key,kind:'system',title,info,url,source,category,keys:[terms,key,source]
}))

const animals=[
  ['dog','سگ','دام کوچک','canine dog'],
  ['cat','گربه','دام کوچک','feline cat'],
  ['horse','اسب','اسب','equine horse'],
  ['cow','گاو','دام بزرگ','cattle گاو شیری گله'],
  ['sheep','گوسفند','دام سبک','sheep میش بره'],
  ['goat','بز','دام سبک','goat بزغاله']
]
export const domestic:Item[]=animals.map(([key,title,category,terms])=>({
  id:'species/'+key,kind:'species',title,category,keys:[terms],picture:key+'.webp',species:title,
  subtitle:key.charAt(0).toUpperCase()+key.slice(1),info:'راهنماهای بالینی و منابع منتخب برای '+title
}))
export const references:Item[]=international.map(([key,title,source,url,species,topic,terms])=>{
  const animal=domestic.find(a=>species.startsWith(a.id.slice(8)))!
  return {id:'reference/'+key,kind:'reference',title,source,url,category:animal.category,topic,
    picture:animal.picture,info:source+' · متن انگلیسی', keys:[topic,terms,source,...species.split(' ').map(s=>domestic.find(a=>a.id==='species/'+s)!.title)],groups:species.split(' ')}
})
export const aftercare:Item={id:'aftercare',kind:'tool',title:'برگهٔ پس از ویزیت',category:'پیگیری',
  info:'تهیهٔ برگهٔ مراقبت، زمان پیگیری و کد راهنمای صاحب حیوان برای چاپ در درمانگاه.',
  keys:['ترخیص','برگه ویزیت','دستور مراقبت','پیگیری','چاپ','aftercare','discharge','QR']}
const nestedServices = new Set(['system/map','system/hospitals','system/courses'])
export const systems = allSystems.filter(item=>!nestedServices.has(item.id))
export const catalogue=[...domestic,...handouts,...calculators,aftercare,...references,...allSystems,...books,...articles,...glossary]
export const lookup = new Map(catalogue.map(x=>[x.id,x]))
export function productResults(items:Item[],query:string){
  const found:Item[]=[]
  let doseShown=false
  let vetYabShown=false
  for(const item of items){
    if(nestedServices.has(item.id)||item.id==='system/vetyab'){
      if(vetYabShown)continue
      vetYabShown=true
      found.push(lookup.get('system/vetyab')!)
    }else if(item.kind==='drug'||item.id==='system/vetdose'){
      if(doseShown)continue
      doseShown=true
      const dose=lookup.get('system/vetdose')!
      found.push(item.kind==='drug'?{...dose,title:'جست‌وجوی دارو در وت‌دوز پرو',url:at('vetdose/drugs?q='+encodeURIComponent(query))}:dose)
    }else found.push(item)
  }
  return found
}
export const href=(item:Item)=> nestedServices.has(item.id)?'/vetyab/':item.kind==='system'||item.kind==='reference'?item.url!:at(item.id)
export const linkProps=(item:Item)=>({href:href(item),...(!href(item).startsWith('/')?{target:'_blank',rel:'noreferrer'}:{})})
export const photo=(item:Item)=>item.cover?'/books/'+item.cover:item.picture?'/photos/'+item.picture:'/images/animals.webp'
// The browser tab and Google's heading; the page itself may use a shorter one
export const tabTitle=(item:Item)=>item.kind==='drug'?item.title+' ('+item.subtitle+')'
  :item.kind==='species'?item.title+'، منابع بالینی':item.title
