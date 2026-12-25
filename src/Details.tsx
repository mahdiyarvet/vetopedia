import {lazy, Suspense} from 'react'
import {ArrowLeft, ArrowUpLeft, BookOpen, Download, FileText, Info, LibraryBig, ShieldAlert, Stethoscope, Printer} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {articles, books, calculators, date, glossary, handouts, lookup, origin, photo, references, search, searchURL, type Item} from './catalog'
import {Save, CopyText, Page, List, SectionTitle} from './ui'
import Calculator from './Calculator'
const Reader=lazy(()=>import('./Reader'))

export default function Detail({item}:{item:Item}){
  const save=<Save item={item} label/>
  const action=<a className="outline" href={item.url} rel="noreferrer" target="_blank">مشاهده در منبع<ArrowUpLeft size={17}/></a>
  if(item.kind==='tool')return <Page title={item.title} narrow desc={item.info} action={save} back={['tools','ابزارهای بالینی']}>
    <div className="tabs filters">{calculators.map(x=><a key={x.id} aria-current={x.id===item.id?'page':undefined} href={'#/'+x.id}>{x.title}</a>)}</div>
    <Calculator type={item.id.split('/')[1] as 'dose'|'convert'|'weight'|'infusion'}/>
  </Page>
  if(item.kind==='drug'){
    const related=glossary.filter(x=>x.id!==item.id&&item.groups!.some(g=>x.groups!.includes(g)))
    return <Page title={item.title} back={['drugs','بانک داروها']} action={save} narrow>
      <section className="drug-detail">
        <div className="art vials"/><div><h2 dir="ltr">{item.subtitle}</h2>
          <div className="tabs">{item.groups?.map(g=><a key={g} href={'#/drugs?group='+g}>{g}</a>)}</div>
          {item.keys.length>item.groups!.length&&<p>نام دیگر در منبع · {item.keys.slice(item.groups!.length).join('، ')}</p>}
          <p>منبع نام و گروه · Vet Hospital 2.4</p></div>
        <CopyText value={item.subtitle!}>کپی نام انگلیسی</CopyText>
      </section>
      <div className="warning"><ShieldAlert size={20}/>نام و گروه دارویی در حال بازبینی است. برای تجویز، نام مادهٔ مؤثره، گونه و دوز را در مرجع معتبر کنترل کنید.</div>
      <div className="buttons"><a className="primary" href="https://vetdosepro.ir/" rel="noreferrer" target="_blank">ورود به VetDose Pro<ArrowUpLeft size={17}/></a>
        <a className="outline" href="#/calc/dose">محاسبه با دوز تجویزشده<ArrowLeft size={17}/></a></div>
      {related.length>0&&<div className="subsection"><SectionTitle title="در همین گروه" icon={LibraryBig} link={'#/drugs?group='+item.category} text="مرور گروه"/><List items={related.slice(0,4)}/></div>}
    </Page>
  }
  if(item.kind==='article'){
    const related=articles.filter(x=>x.id!==item.id&&item.category===x.category)
    const guides=handouts.filter(x=>item.title.includes(x.species!)||x.picture===item.picture)
    return <Page title={item.title} back={['articles','دانشنامه']} narrow>
      <div className="reader-meta"><span>{item.category}</span>دکتر مهدیار رمزگویان · {date(item.time!)}
        <div>{save}<button className="outline" title="چاپ" onClick={()=>window.print()}><Printer size={18}/></button></div>
      </div>
      <img className="reader-photo" src={photo(item)} alt=""/>
      <div className="source">مقالهٔ آموزشی برای صاحبان حیوانات · {item.source}</div>
      <Suspense fallback={<p>در حال دریافت متن…</p>}><Reader item={item}/></Suspense>
      <div className="buttons">{action}<CopyText value={item.url!}>کپی لینک اصلی</CopyText></div>
      <section className="subsection"><SectionTitle title="برای مطالعه بیشتر" icon={BookOpen}/>
        <List items={[...guides.slice(0,2),...related.slice(0,2)]}/></section>
    </Page>
  }
  if(item.kind==='book'){
    return <Page title={item.title} back={['library','کتابخانه']} action={save} narrow>
      <div className="drug-detail"><div className="art books"/><div><h3>معرفی منبع</h3><p>{item.info}</p></div></div>
      <div className="buttons">{action}<CopyText value={item.url!}>کپی لینک کتاب</CopyText></div>
      <div className="subsection"><SectionTitle title="سایر منابع" icon={LibraryBig} link="#/library" text="کتابخانه"/><List items={books.filter(x=>x.id!==item.id).slice(0,4)}/></div>
    </Page>
  }

  const owner=item.kind==='guide'
  const id=item.id.split('/')[1]
  const shareUrl=origin+'/downloads/'+item.pdf
  const related=owner?search(item.species!,articles).filter(x=>x.category===item.category):references.filter(x=>x.groups?.includes(id))
  const extra=owner?[...books.filter(b=>b.title.includes(item.category)),...handouts.filter(x=>x.category===item.category&&x.id!==item.id)]:[]
  const tools= [lookup.get('calc/weight')!,item.category==='خزندگان'?lookup.get('system/uvb')!:lookup.get('calc/convert')!]
  return <Page title={item.species!} back={['species','اطلس گونه‌ها']} desc={item.category+' · '+item.subtitle} action={save}>
    <div className="animal-panel">
      <img src={photo(item)} alt={item.species}/>
      <div><h2>{owner?'راهنمای مراقبت در خانه':'منابع حرفه‌ای'}</h2>
        <p>{owner?item.info:'این مجموعه به متن اصلی راهنماهای حرفه‌ای به زبان انگلیسی پیوند می‌دهد. پیش از استفاده، تناسب راهنما با شرایط بیمار و ضوابط محلی را بررسی کنید.'}</p>
        <div className="buttons">
        {owner?<><a target="_blank" rel="noreferrer" className="primary" href={'/guides/'+item.pdf}><FileText size={18}/>مشاهده PDF</a>
        <a className="outline" href={'/guides/'+item.pdf} download><Download size={18}/>دریافت</a>
        <CopyText value={shareUrl}>کپی لینک عمومی</CopyText></>:<a className="outline" href="#/library">کتابخانه<ArrowLeft size={17}/></a>}</div>
      </div>
      {owner&&<div className="qrcode"><QRCodeSVG value={shareUrl} level="M" size={128} marginSize={3} title="لینک عمومی فایل مراقبت"/><small>اسکن برای صاحب حیوان</small></div>}
    </div>
    {owner&&<p className="source">فایل آموزشی دکتر مهدیار رمزگویان · <a className="textlink" href={item.url} target="_blank" rel="noreferrer">صفحهٔ اصلی راهنما<ArrowUpLeft size={15}/></a></p>}
    {related.length>0&&<section className="subsection"><SectionTitle title={owner?'مقالات مرتبط':'راهنماهای بالینی'} icon={BookOpen} link={owner?searchURL(item.species!):'#/library'} text="مشاهده همه"/><List items={related.slice(0,6)}/></section>}
    <section className="subsection"><SectionTitle title="ابزارهای مرتبط" icon={Stethoscope} link="#/tools" text="همه ابزارها"/><List items={tools}/></section>
    {extra.length>0&&<section className="subsection"><SectionTitle title={'بیشتر دربارهٔ '+item.category} icon={LibraryBig} link={'#/guides?group='+item.category} text="همه راهنماها"/><List items={extra.slice(0,4)}/></section>}
  </Page>
}
