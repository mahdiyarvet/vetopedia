// Used only while building: the HTML and the search-engine details of every page.
import {prerender as render} from 'react-dom/static'
import App from './App'
import {at, catalogue, lookup, photo, tabTitle, type Item} from './catalog'
import {collections} from './Browse'
import {readFrom} from './reading'

export {readFrom}
export const site='https://vetopedia.ir'
export type Head={title:string,description:string,canonical:string,image:string,hidden:boolean}
const main='وتوپدیا | مرجع جامع دامپزشکی ایران'
const own:Record<string,[string,string]>={
  'vetdose/drugs':['بانک داروها | وت‌دوز پرو','جست‌وجوی فارسی و انگلیسی نام داروها و گروه‌های دارویی.'],
  vetdose:['وت‌دوز پرو | وتوپدیا','معرفی فرمولاری دامپزشکی و محاسبات دارویی VetDose Pro.'],
  vetyab:['وت‌یاب | وتوپدیا','معرفی نقشهٔ دامپزشکان، مراکز دامپزشکی و دوره‌های عملی وت‌یاب.'],
  account:['حساب کاربری | وتوپدیا','ورود و ثبت‌نام در وتوپدیا، پنل شخصی و نشانک‌های من.'],
  '':[main,'وتوپدیا، مرجع فارسی دامپزشکی ایران. جست‌وجوی فارسی و انگلیسی، محاسبه‌گرهای بالینی، واژه‌نامه داروها، مقاله و راهنمای مراقبت از حیوانات.'],
  explore:['همه بخش‌ها | وتوپدیا','همهٔ بخش‌های وتوپدیا: مقاله‌ها، بانک داروها، محاسبه‌گرها، اطلس گونه‌ها، کتابخانه و سامانه‌های دامپزشکی.'],
  about:['درباره وتوپدیا و دکتر مهدیار رمزگویان','وتوپدیا حاصل کار دکتر مهدیار رمزگویان در طب پرندگان، خزندگان و حیوانات اگزوتیک است. منابع، حدود استفاده و حریم خصوصی.'],
  credits:['منابع تصاویر | وتوپدیا','نام عکاس و مجوز عکس‌های وتوپدیا.'],
  tools:['ابزارهای بالینی | وتوپدیا','محاسبهٔ دوز دارو، سرعت انفوزیون، تغییر وزن و تبدیل واحد برای دامپزشکان، روی همین دستگاه و بدون ارسال اطلاعات.'],
  vetref:['VetRef Pro، جست‌وجو در کتاب‌های خودتان | وتوپدیا','برنامهٔ ویندوز برای پیدا کردن مطلب در کتاب‌های PDF دامپزشکی خودتان، با نام کتاب و شمارهٔ صفحه.'],
  saved:['نشان‌شده‌ها | وتوپدیا','دسترسی به مقاله‌ها، ابزارها، گونه‌ها و منابع نشان‌شده.']
}
const isPage=(x:Item)=>x.kind!=='reference'&&x.kind!=='system'
export const paths=[...Object.keys(own),...Object.keys(collections),...catalogue.filter(isPage).map(x=>x.id)]

export function head(path:string):Head{
  const canonical=site+at(path),image=site+'/images/animals.webp',hidden=path==='drugs'||path==='saved'||path==='search'||path==='account'
  if(own[path])return {title:own[path][0],description:own[path][1],canonical,image:path==='vetdose'||path==='vetyab'?site+'/products/'+path+'.webp':path==='vetref'?site+'/vetref/search-light.webp':image,hidden}
  if(collections[path])return {title:collections[path][0]+' | وتوپدیا',description:collections[path][1],canonical,image,hidden}
  const item=lookup.get(path)!
  const description=item.kind==='drug'?`${item.title} (${item.subtitle}) از گروه ${item.groups!.join('، ')}. نام فارسی و انگلیسی، داروهای هم‌گروه و جست‌وجوی مستقیم در منابع دامپزشکی.`:item.info
  return {title:tabTitle(item)+' | وتوپدیا',description,hidden,
    // The articles first appeared on the author's other site, which stays the original for search engines
    canonical:item.kind==='article'?item.url!:canonical,
    image:item.picture?site+photo(item):image}
}
export async function html(path:string){
  const errors:unknown[]=[]
  const {prelude}=await render(<App path={path}/>,{progressiveChunkSize:Infinity,onError:e=>{errors.push(e)}})
  const text=await new Response(prelude).text()
  if(errors.length)throw errors[0]
  return text
}
