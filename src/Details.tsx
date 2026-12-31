import cases from './data/cases.json'
import {Suspense, type ReactNode} from 'react'
import {ArrowLeft, ArrowUpLeft, BookOpen, Download, FileText, Globe2, Info, LibraryBig, ShieldAlert, Stethoscope, Printer} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {articles, books, calculators, date, glossary, handouts, lookup, number, origin, photo, references, searchURL, at, tabTitle, type Item} from './catalog'
import {find} from './search'
import {Save, CopyText, Page, List, SectionTitle} from './ui'
import Calculator from './Calculator'
import {clinical, type Clinical} from './clinical'
import mentions from './data/mentions.json'
import {Reader} from './parts'

const facts=(q:string)=>[
  {name:'MSD Veterinary Manual',about:'مرجع عمومی دامپزشکی',url:'https://www.msdvetmanual.com/searchresults?query='+q},
  {name:'DailyMed',about:'برگهٔ رسمی فرآورده‌های دامی آمریکا',url:'https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=animal&query='+q},
  {name:'PubMed',about:'مقاله‌های پژوهشی دامپزشکی',url:'https://pubmed.ncbi.nlm.nih.gov/?term='+q+'+veterinary'}
]
function Drug({item,save}:{item:Item,save:ReactNode}){
  const id=item.id.slice(5),record=clinical[id]
  const related=glossary.filter(x=>x.id!==item.id&&item.groups!.some(g=>x.groups!.includes(g)))
  const named=((mentions as Record<string,string[]>)[id]??[]).map(key=>lookup.get('article/'+key)).filter((x):x is Item=>!!x)
  const other=item.keys.slice(item.groups!.length)
  return <Page title={item.title} tab={tabTitle(item)} back={['vetdose/drugs','بانک داروهای وت‌دوز پرو']} action={save} narrow>
    <section className="drug-detail">
      <div className="art vials"/><div><h2 dir="ltr">{item.subtitle}</h2>
        <div className="tabs">{item.groups?.map(g=><a key={g} href={at('vetdose/drugs?group='+g)}>{g}</a>)}</div>
        {other.length>0&&<p>نام دیگر در منبع · {other.join('، ')}</p>}
        <p>منبع نام و گروه · Vet Hospital 2.4</p></div>
      <CopyText value={item.subtitle!}>کپی نام انگلیسی</CopyText>
    </section>
    {record?<Record record={record}/>
    :<div className="warning"><ShieldAlert size={20}/>این صفحه فقط نام و گروه دارو را دارد و هر دو در حال بازبینی‌اند. دوز، منع مصرف و تداخل را در منابع زیر ببینید.</div>}
    <section className="subsection"><SectionTitle title="این دارو در منابع معتبر" icon={Globe2}/>
      <div className="directory facts">{facts(encodeURIComponent(item.subtitle!)).map(f=><a key={f.name} href={f.url} target="_blank" rel="noreferrer"><div><h3 dir="ltr">{f.name}</h3><p>{f.about}</p></div><ArrowUpLeft size={18}/></a>)}</div>
      <div className="buttons after"><a className="primary" href="/calc/dose/">محاسبه با دوز تجویزشده<ArrowLeft size={17}/></a>
        <a className="outline" href="/vetdose/">ورود به VetDose Pro<ArrowUpLeft size={17}/></a></div>
    </section>
    {named.length>0&&<section className="subsection"><SectionTitle title="در مقاله‌های دانشنامه" icon={BookOpen}/><List items={named.slice(0,4)}/></section>}
    {related.length>0&&<section className="subsection"><SectionTitle title="در همین گروه" icon={LibraryBig} link={at('vetdose/drugs?group='+item.category)} text="مرور گروه"/><List items={related.slice(0,4)}/></section>}
  </Page>
}
function Record({record}:{record:Clinical}){
  return <section className="clinical">
    {record.uses.length>0&&<><h2>کاربرد</h2><ul>{record.uses.map(x=><li key={x}>{x}</li>)}</ul></>}
    {record.doses.length>0&&<><h2>دوز</h2><div className="table-scroll"><table>
      <thead><tr><th>گونه</th><th>دوز</th><th>راه تجویز</th><th>فاصله</th><th>منبع</th></tr></thead>
      <tbody>{record.doses.map((d,i)=><tr key={i}><td>{d.species}{d.use&&<small>{d.use}</small>}</td><td><bdi dir="ltr">{d.dose}</bdi></td><td>{d.route}</td><td>{d.interval}</td><td>{number(d.source)}</td></tr>)}</tbody>
    </table></div></>}
    {record.cautions.length>0&&<><h2>احتیاط و منع مصرف</h2><ul>{record.cautions.map(x=><li key={x}>{x}</li>)}</ul></>}
    <h2>منابع</h2><ol>{record.sources.map(s=><li key={s.title} dir="auto">{s.url?<a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>:s.title}</li>)}</ol>
    <p className="source">بازبینی · {record.reviewer} · {date(Date.parse(record.reviewed))}</p>
  </section>
}
const strict=(item:Item)=>{const {items,near}=find(item.species!,articles,false);return near?[]:items}

export default function Detail({item}:{item:Item}){
  const save=<Save item={item} label/>
  const action=<a className="outline" href={item.url} rel="noreferrer" target="_blank">مشاهده در منبع<ArrowUpLeft size={17}/></a>
  if(item.kind==='tool')return <Page title={item.title} narrow desc={item.info} action={save} back={['tools','ابزارهای بالینی']}>
    <div className="tabs filters calculator-tabs">{calculators.map(x=><a key={x.id} aria-current={x.id===item.id?'page':undefined} href={at(x.id)}>{x.title}</a>)}</div>
    <Calculator type={item.id.split('/')[1] as 'dose'|'convert'|'weight'|'infusion'}/>
  </Page>
  if(item.kind==='drug')return <Drug item={item} save={save}/>
  if(item.kind==='article'){
    const example=cases[item.id as keyof typeof cases]
    const sensitive=example?.sensitive
    const clinical=example && <figure className="case-photo">
      <a href={'/cases/'+example.file} target="_blank" rel="noreferrer" aria-label="باز کردن تصویر در اندازهٔ اصلی">
        <img src={'/cases/'+example.file} alt={example.caption} loading={sensitive?'lazy':'eager'}/>
      </a>
      <figcaption>{example.caption}
        <div><a href={example.source} title={example.title} target="_blank" rel="noreferrer">{example.figure ? 'منبع شکل '+number(example.figure) : 'منبع تصویر'} · <bdi>{example.author}</bdi></a>
        <a dir="ltr" href={example.licenseUrl}>{example.license}</a>
        {!example.figure && <small>نسخهٔ بهینه‌شده برای وب</small>}
        <a href={'/cases/'+example.file} target="_blank" rel="noreferrer">بزرگ‌نمایی ↗</a></div>
      </figcaption>
    </figure>
    const related=articles.filter(x=>x.id!==item.id&&item.category===x.category)
      .sort((a,b)=>Number(b.topic===item.topic)-Number(a.topic===item.topic))
    const guides=handouts.filter(x=>item.title.includes(x.species!)||x.id==='guide/'+item.topic)
    return <Page title={item.title} back={['articles','دانشنامه']} narrow>
      <div className="reader-meta"><span>{item.category}</span>دکتر مهدیار رمزگویان · {date(item.time!)}
        <div>{save}<button className="outline" title="چاپ" onClick={()=>window.print()}><Printer size={18}/></button></div>
      </div>
      {example && !sensitive ? clinical : <img className="reader-photo" src={photo(item)} alt={item.species||item.category} fetchPriority="high"/>}
      {sensitive && <details className="case-warning"><summary>مشاهدهٔ تصویر بالینی (ممکن است آزاردهنده باشد)</summary>{clinical}</details>}
      <div className="source">مقالهٔ آموزشی برای صاحبان حیوانات · {item.source}</div>
      <Suspense fallback={<p>در حال دریافت متن…</p>}><Reader item={item}/></Suspense>
      <div className="buttons">{action}<CopyText value={item.url!}>کپی لینک اصلی</CopyText></div>
      <a className="article-author" href="/about/" rel="author">
        <img src="/images/mahdiyar.webp" width="64" height="64" loading="lazy" alt=""/>
        <span><small>دربارهٔ نویسنده</small><strong>دکتر مهدیار رمزگویان</strong>
          <span className="author-note">دامپزشک باغ پرندگان تهران و سازندهٔ وتوپدیا هستم. دربارهٔ سلامت و رفتار پرندگان، خزندگان و دیگر حیوانات اگزوتیک می‌نویسم.</span>
        </span>
        <b>بیشتر دربارهٔ من <ArrowLeft size={16}/></b>
      </a>
      <section className="subsection"><SectionTitle title="برای مطالعه بیشتر" icon={BookOpen}/>
        <List items={[...guides.slice(0,2),...related.slice(0,2)]}/></section>
    </Page>
  }
  if(item.kind==='book'){
    return <Page title={item.title} back={['library','کتابخانه']} action={save} narrow>
      <div className="book-showcase">
        <img src={photo(item)} width="210" height="280" alt="" fetchPriority="high"/>
        <div><span>{item.category}</span><h2>دربارهٔ کتاب</h2><p>{item.info}</p>
          <a className="primary" href={item.url} target="_blank" rel="noreferrer">مشاهدهٔ معرفی کامل<ArrowUpLeft size={17}/></a>
        </div>
      </div>
      <div className="buttons book-actions"><CopyText value={item.url!}>کپی لینک کتاب</CopyText>
        <a className="textlink" href="/vetref/"><LibraryBig size={18}/>جست‌وجو در فایل‌های خودتان با وت‌رف پرو</a></div>
      <div className="subsection"><SectionTitle title="سایر منابع" icon={LibraryBig} link="/library/" text="کتابخانه"/><List items={books.filter(x=>x.id!==item.id).slice(0,4)}/></div>
    </Page>
  }

  const owner=item.kind==='guide'
  const id=item.id.split('/')[1]
  const shareUrl=origin+'/downloads/'+item.pdf
  const related=owner?strict(item).filter(x=>x.category===item.category):references.filter(x=>x.groups?.includes(id))
  const extra=owner?[...books.filter(b=>b.title.includes(item.category)),...handouts.filter(x=>x.category===item.category&&x.id!==item.id)]:[]
  const tools= [lookup.get('calc/weight')!,item.category==='خزندگان'?lookup.get('system/uvb')!:lookup.get('calc/convert')!]
  return <Page title={item.species!} tab={tabTitle(item)} back={['species','اطلس گونه‌ها']} desc={item.category+' · '+item.subtitle} action={save}>
    <div className="animal-panel">
      <img src={photo(item)} alt={item.species}/>
      <div><h2>{owner?'راهنمای مراقبت در خانه':'منابع حرفه‌ای'}</h2>
        <p>{owner?item.info:'این مجموعه به متن اصلی راهنماهای حرفه‌ای به زبان انگلیسی پیوند می‌دهد. پیش از استفاده، تناسب راهنما با شرایط بیمار و ضوابط محلی را بررسی کنید.'}</p>
        <div className="buttons">
        {owner?<><a target="_blank" rel="noreferrer" className="primary" href={'/guides/'+item.pdf}><FileText size={18}/>مشاهده PDF</a>
        <a className="outline" href={'/guides/'+item.pdf} download><Download size={18}/>دریافت</a>
        <CopyText value={shareUrl}>کپی لینک عمومی</CopyText></>:<a className="outline" href="/library/">کتابخانه<ArrowLeft size={17}/></a>}</div>
      </div>
      {owner&&<div className="qrcode"><QRCodeSVG value={shareUrl} level="M" size={128} marginSize={3} title="لینک عمومی فایل مراقبت"/><small>اسکن برای صاحب حیوان</small></div>}
    </div>
    <div className="buttons"><a className="outline" href={'/aftercare/?animal='+id}><Printer size={17}/>ساخت برگهٔ ویزیت برای {item.species}</a></div>
    {owner&&<p className="source">فایل آموزشی دکتر مهدیار رمزگویان · <a className="textlink" href={item.url} target="_blank" rel="noreferrer">صفحهٔ اصلی راهنما<ArrowUpLeft size={15}/></a></p>}
    {owner&&related.length>0&&<section className="subsection"><SectionTitle title="مقالات مرتبط" icon={BookOpen} link={searchURL(item.species!)} text="مشاهده همه"/><List items={related.slice(0,6)}/></section>}
    {!owner&&[...new Set(related.map(x=>x.topic!))].map(topic=><section className="subsection" key={topic}><SectionTitle title={topic} icon={BookOpen}/><List items={related.filter(x=>x.topic===topic)}/></section>)}
    <section className="subsection"><SectionTitle title="ابزارهای مرتبط" icon={Stethoscope} link="/tools/" text="همه ابزارها"/><List items={tools}/></section>
    {extra.length>0&&<section className="subsection"><SectionTitle title={'بیشتر دربارهٔ '+item.category} icon={LibraryBig} link={at('guides?group='+item.category)} text="همه راهنماها"/><List items={extra.slice(0,4)}/></section>}
  </Page>
}
