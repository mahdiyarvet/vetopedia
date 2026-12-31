import credits from './data/credits.json'
import {Page} from './ui'
function license(name:string){
  if(name==='CC0')return 'https://creativecommons.org/publicdomain/zero/1.0/'
  if(name.toLowerCase()==='public domain')return 'https://creativecommons.org/publicdomain/mark/1.0/'
  return 'https://creativecommons.org/licenses/'+name.toLowerCase().split(' ').slice(1).join('/')+'/'
}
export default function Credits(){
  return <Page title="منابع تصاویر" desc="تصویرسازی‌های صفحهٔ اصلی با ImageGen برای وتوپدیا ساخته شده‌اند. عکس‌های زیر از مجموعه‌های اگزوتیک با مهدیار ، VetDose و iNaturalist گردآوری شده‌اند. اندازه و قالب بعضی فایل‌ها برای نمایش وب تغییر کرده است.">
    <div className="directory credits">{Object.entries(credits).map(([file,c])=>
      <div key={file}><img loading="lazy" src={'/photos/'+file.replace('.jpg','.webp')} alt=""/>
        <div dir="auto"><a href={c.url} target="_blank" rel="noreferrer">{c.artist||c.title}</a>
        <a href={c.license==='CC BY'?c.url:license(c.license)} target="_blank" rel="noreferrer">{c.license}</a></div></div>)}</div>
  </Page>
}
