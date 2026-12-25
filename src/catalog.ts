import rawLibrary from './data/library.json' with { type: 'json' }
import rawDrugs from './data/drugs.json' with { type: 'json' }

export const origin = 'https://exoticsbymahdiyar.ir'
export const kinds = {
  article:'مقاله', drug:'واژه‌نامه دارویی', guide:'راهنمای مراقبت', book:'کتاب',
  reference:'راهنمای بالینی', tool:'ابزار بالینی', system:'سامانه', species:'گونه'
}
export type Kind = keyof typeof kinds
export type Item = {
  id:string, kind:Kind, title:string, info:string, category:string, keys:string[],
  picture?:string, url?:string, time?:number, subtitle?:string, groups?:string[],
  species?:string, pdf?:string, source?:string
}
export const number = (n:number) => n.toLocaleString('fa-IR')
export const date = (n:number) => new Date(n).toLocaleDateString('fa-IR',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Tehran'})
export const searchURL = (s:string) => '#/search?q=' + encodeURIComponent(s.trim())
export const normalize = (s:string) => s.normalize('NFKC').toLowerCase()
  .replace(/[أإآ]/g,'ا').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[ۀة]/g,'ه')
  .replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)&15))
  .replace(/[\u064b-\u065f\u0670ـ]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const compact = (s:string) => normalize(s).replaceAll(' ','')
const synonyms = [
 ['عروس هلندی','کاکاتیل','cockatiel','nymphicus hollandicus'],['طوطی خاکستری','کاسکو','african grey'],
 ['پیتون توپی','بال پایتون','بال پیتون','ball python','python regius'], ['بردد دراگون','اژدهای ریشو','bearded dragon'],
 ['خرگوش','rabbit'],['مرغ عشق','بادجریگار','budgie','budgerigar'],['مرغ مینا','mynah'],
 ['خوکچه هندی','guinea pig'],['مار ذرت','مار کورن','corn snake'],['همستر','hamster'],
 ['ایگوانا','iguana'],['قناری','canary'],['پرندگان','پرنده','bird'],['خزنده','خزندگان','reptile'],
 ['لاک پشت','turtle','tortoise'],['گکو','gecko'],['طوطی','parrot'],['سگ','dog','canine'],
 ['گربه','cat','feline'],['اسب','horse','equine'],['گاو','cow','bovine','cattle'],
 ['واکسن','واکسیناسیون','vaccination'],['دوز','دز','dose','dosage'],['سرم','مایع درمانی','انفوزیون','infusion'],
 ['رادیولوژی','رادیوگرافی','xray'],['تغذیه','nutrition'],['کتاب','book'],['دارو','drug'],
 ['انروفلوکساسین','انروفلوکساسین','انرو فلوکساسین','enrofloxacin'],['ملوکسیکام','ملوکسیکم','meloxicam']
].map(set=>set.map(compact))

const library:Item[] = rawLibrary.map(entry=>{
  const slug = entry.url.split('/').pop()!
  const isGuide = entry.kind==='guide'
  const name = slug.replace(/^care-guide-/,'')
  const pic = entry.image.split('/').pop()!
  return {
    id:isGuide?'guide/'+name:entry.kind+'/'+slug, title:entry.title.replace(' (PDF)',''), info:entry.description,
    category:entry.category==='پستانداران'?'پستانداران کوچک':entry.category,
    kind:entry.kind as Kind, picture:pic.endsWith('.jpg')?pic.replace('.jpg','.webp'):undefined,
    time:entry.timestamp, keys:[...entry.keywords,name], url:origin+entry.url+'/', source:'اگزوتیک با مهدیار',
    species:entry.species, pdf:isGuide?slug+'.pdf':undefined,
    subtitle:isGuide?name.replaceAll('-',' ').replace(/\b[a-z]/g,c=>c.toUpperCase()):undefined
  }
})
export const articles=library.filter(x=>x.kind==='article').sort((a,b)=>b.time!-a.time!)
export const handouts=library.filter(x=>x.kind==='guide').sort((a,b)=>a.species!.localeCompare(b.species!,'fa'))
export const books=library.filter(x=>x.kind==='book')
export const glossary:Item[]=rawDrugs.map(x=>({
  id:'drug/'+encodeURIComponent(x.en),kind:'drug',title:x.fa,subtitle:x.en,category:x.groups[0],groups:x.groups,
  info:x.groups.join('، '),keys:[...x.groups,...x.aliases],source:'Vet Hospital'
}))

export const calculators:Item[] = [
  ['dose','محاسبه دوز دارو','مقدار دارو و حجم محلول را با وزن، دوز تجویزشده و غلظت به دست آورید.','تجویز مقدار دوز دارو mg kg ml'],
  ['infusion','سرعت انفوزیون','حجم و مدت تزریق را به میلی‌لیتر در ساعت و قطره در دقیقه تبدیل کنید.','سرم مایعات مایع درمانی fluid drip'],
  ['weight','تغییر وزن','اختلاف وزن بین دو ویزیت را به گرم و درصد محاسبه کنید.','وزن کشی کاهش افزایش weight'],
  ['convert','تبدیل واحدها','واحدهای جرم، حجم و دما را به هم تبدیل کنید.','وزن گرم کیلوگرم میلی لیتر دما فارنهایت سانتیگراد units']
].map(([key,title,info,terms])=>({id:'calc/'+key,kind:'tool',title,info,category:'محاسبه‌گر',keys:[terms]}))

const portals = [
  ['vetdose','وت‌دوز پرو','فرمولاری دامپزشکی و محاسبات دارویی بر پایهٔ Plumb’s و BSAVA برای کاربران دارای حساب.','https://vetdosepro.ir/','VetDose Pro','ابزار بالینی','محاسبه دوز دارو'],
  ['uvb','نور و حرارت خزندگان','محاسبه‌گر نور فرابنفش و گرمای تراریوم با فهرست لامپ‌های بازار ایران.',origin+'/tools/reptile-lighting/','Exoticsbymahdiyar','ابزار بالینی','UVB UVA ایگوانا نور خزنده نور'],
  ['xray','رادیولوژی دامپزشکی','ابزار کمکی تحلیل رادیوگرافی با هوش مصنوعی. تفسیر نهایی با دامپزشک است.','https://mahdiyarvet.pythonanywhere.com/xray','VetXray Pro','ابزار بالینی','تصویربرداری عکس رادیولوژی'],
  ['vetref','VetRef Pro، جست‌وجو در کتاب‌های خودتان','برنامهٔ ویندوز برای پیدا کردن مطلب در کتاب‌های PDF خودتان، با نام کتاب و شمارهٔ صفحه.','#/vetref','VetRef Pro','ابزار بالینی','رفرنس جستجو کتاب منابع دانلود نرم‌افزار ویندوز'],
  ['map','نقشه دامپزشکان','جست‌وجوی دامپزشکان و مراکز ارائه‌دهندهٔ خدمات روی نقشهٔ وت‌یاب.','https://vetyab.ir/map','وت‌یاب','ارجاع','ویزیت در محل کلینیک تهران ارجاع دامپزشک'],
  ['hospitals','بیمارستان‌های تهران','فهرست بیمارستان‌های دامپزشکی و مراکز شبانه‌روزی تهران. پیش از ارجاع تلفنی هماهنگ کنید.','https://vetyab.ir/hospitals','وت‌یاب','ارجاع','اورژانس شبانه روزی'],
  ['courses','دوره‌های عملی','جست‌وجوی دوره‌های عملی ویژهٔ دانشجویان دامپزشکی در وت‌یاب.','https://vetyab.ir/courses','وت‌یاب','آموزش','دانشگاه کارآموزی'],
  ['exotics','اگزوتیک با مهدیار','مقالات فارسی، کتابخانه، راهنمای حیوانات اگزوتیک و نوبت ویزیت.',origin+'/','Exoticsbymahdiyar','آموزش','پرندگان خزندگان'],
  ['birds','باغ پرندگان تهران','ورود کارکنان مجاز به بخش‌های کلینیک و قرنطینهٔ باغ پرندگان تهران.','https://tehranbirdgarden.ir/','باغ پرندگان تهران','سازمانی','درمانگاه قرنطینه'],
  ['vetyab','وت‌یاب','خدمات ویزیت در محل و ورود همکاران دامپزشک.','https://vetyab.ir/','Vetyab','ارجاع','دامپزشک ویزیت'],
  ['vetai','مجموعهٔ وت‌اِی‌آی','دسترسی به محاسبات دارو، ابزار رادیولوژی و نسخهٔ نمایشی جست‌وجوی منابع.','https://mahdiyarvet.pythonanywhere.com/','VetAI Pro','ابزار بالینی','هوش مصنوعی هوش‌یار']
]
export const systems:Item[]=portals.map(([key,title,info,url,source,category,terms])=>({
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
const msd='https://www.msdvetmanual.com/management-and-nutrition/'
const international=[
 ['vaccine','راهنمای واکسیناسیون سگ و گربه','WSAVA','https://wsava.org/global-guidelines/vaccination-guidelines/','dog cat','واکسن vaccination'],
 ['fluids','مایع‌درمانی در بیهوشی سگ و گربه','AAHA','https://www.aaha.org/resources/2024-aaha-fluid-therapy-guidelines-for-dogs-and-cats/section-4-fluid-therapy-and%20anesthesia/','dog cat','سرم fluid therapy anesthesia'],
 ['nutrition','ارزیابی تغذیهٔ سگ و گربه','WSAVA','https://wsava.org/global-guidelines/global-nutrition-guidelines/','dog cat','وضعیت بدنی nutrition BCS'],
 ['pain','تشخیص درد حاد و مزمن در سگ و گربه','AAHA','https://www.aaha.org/resources/2022-aaha-pain-management-guidelines-for-dogs-and-cats/acute-vs-chronic-pain/','dog cat','pain management کنترل درد'],
 ['anesthesia','آماده‌سازی سگ و گربه برای بیهوشی','AAHA','https://www.aaha.org/resources/2020-aaha-anesthesia-and-monitoring-guidelines-for-dogs-and-cats/phase-2-day-of-anesthesia/step-3-patient-preparation/','dog cat','anesthesia monitoring پایش'],
 ['horse-vaccine','اصول واکسیناسیون اسب','AAEP','https://aaep.org/guidelines-resources/vaccination-guidelines/principles-of-vaccination/','horse','واکسن vaccination'],
 ['horse-control','کنترل بیماری‌های عفونی اسب','AAEP','https://aaep.org/guidelines-resources/vaccination-guidelines/infectious-disease-control/','horse','پیشگیری infectious disease'],
 ['herd','مدیریت سلامت و تولید گاو شیری','MSD Veterinary Manual',msd+'preventive-health-care-and-husbandry-of-dairy-cattle/health-and-production-management-programs-for-dairy-cattle','cow','گله herd dairy cattle'],
 ['cattle','نیازهای تغذیه‌ای گاو شیری','MSD Veterinary Manual',msd+'nutrition-dairy-cattle/nutritional-requirements-of-dairy-cattle','cow','گله nutrition dairy cattle'],
 ['sheep','اصول مدیریت گلهٔ گوسفند','MSD Veterinary Manual',msd+'preventative-health-care-and-husbandry-of-sheep/general-management-of-sheep','sheep','میش بره management'],
 ['goats','اصول مدیریت گلهٔ بز','MSD Veterinary Manual',msd+'preventative-health-care-and-husbandry-of-goats/general-management-of-goats','goat','بزغاله management'],
 ['goats-nutrition','نیازهای تغذیه‌ای بز','MSD Veterinary Manual',msd+'nutrition-goats/nutritional-requirements-of-goats','goat','nutrition']
]
export const references:Item[]=international.map(([key,title,source,url,species,terms])=>{
  const animal=domestic.find(a=>species.startsWith(a.id.slice(8)))!
  return {id:'reference/'+key,kind:'reference',title,source,url,category:animal.category,
    picture:animal.picture,info:source+' · متن انگلیسی', keys:[species,terms,source],groups:species.split(' ')}
})
export const catalogue=[...domestic,...handouts,...calculators,...references,...systems,...books,...articles,...glossary]
export const lookup = new Map(catalogue.map(x=>[x.id,x]))
export const href=(item:Item)=> item.kind==='system'||item.kind==='reference'?item.url!:'#/'+item.id
export const linkProps=(item:Item)=>({href:href(item),...(!href(item).startsWith('#')?{target:'_blank',rel:'noreferrer'}:{})})
export const photo=(item:Item)=>item.picture?'/photos/'+item.picture:'/images/animals.webp'

const searchIndex = new Map(catalogue.map(x=>{
  const titles = [x.title,x.species,x.subtitle].filter(Boolean).map(s=>compact(s!))
  const key = [x.category,kinds[x.kind],...x.keys].map(compact).join('|')
  return [x.id,{titles,key,all:[...titles,key,compact(x.info)].join('|')}]
}))
export function search(q:string, items:Item[]=catalogue){
  const words=normalize(q).split(' ')
  if(!words[0]) return items
  const phrase=words.join('')
  const alternatives=synonyms.find(set=>set.includes(phrase))??[phrase]
  const terms=words.map(w=>synonyms.find(set=>set.includes(w))??[w])
  const matches:{item:Item,score:number}[]=[]
  for(const item of items){
    const t=searchIndex.get(item.id)!
    let score=0
    if (t.titles.includes(phrase)) score=120
    else if (t.titles.some(v=>alternatives.includes(v))) score=110
    else if (t.titles.some(v=>v.startsWith(phrase))) score=95
    else if (t.titles.some(v=>v.includes(phrase))) score=85
    else if (t.titles.some(v=>alternatives.some(w=>v.includes(w)))) score=78
    else if (alternatives.some(w=>t.key.includes(w))) score=65
    else if (terms.every(set=>set.some(word=>t.all.includes(word)))) {
      score=terms.every(set=>set.some(w=>t.titles.some(v=>v.includes(w))))?72:35
    } else if (alternatives.some(w=>t.all.includes(w))) score=20
    if(score>0) matches.push({item,score})
  }
  return matches.sort((a,b)=>b.score-a.score).map(r=>r.item)
}
