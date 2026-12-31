import {use,useState} from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {lookup,origin,at,number,type Item} from './catalog'
import {ListTree,ChevronDown,ArrowUp} from 'lucide-react'
import {articleText} from './reading'

function articleLink(href:string){
  const slug=href.replace(/\/$/,'').split('/').pop()
  let key=''
  if(href.startsWith('/articles/'))key='article/'+slug
  if(href.startsWith('/books/'))key=slug?.startsWith('care-guide-')?'guide/'+slug.slice(11):'book/'+slug
  return lookup.has(key)?at(key):origin+href
}
export default function Reader({item}:{item:Item}){
  const [size,resize]=useState(0)
  const text=use(articleText(item.id.slice(8)))
  if(!text)return <div className="note">متن مقاله در دسترس نیست. از دکمهٔ «مشاهده در منبع» استفاده کنید.</div>
  const headings=Array.from(text.matchAll(/^##\s+(.+)$/gm),m=>({
    id:'section-'+m.index,
    title:m[1].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[*_`]/g,'').trim()
  }))
  const minutes=Math.max(1,Math.ceil(text.trim().split(/\s+/).length/200))
  return <article className="prose reader" data-size={size}>
    <div className="reading-options">
      <span>حدود {number(minutes)} دقیقه مطالعه</span>
      <div role="group" aria-label="اندازهٔ متن مقاله">
        <button aria-label="کوچک‌تر کردن متن" disabled={size===-1} onClick={()=>resize(size-1)}>−</button>
        <button aria-label="اندازهٔ پیش‌فرض" onClick={()=>resize(0)}>الف</button>
        <button aria-label="بزرگ‌تر کردن متن" disabled={size===2} onClick={()=>resize(size+1)}>+</button>
      </div>
    </div>
    {headings.length>1&&<details className="contents" id="contents">
      <summary><ListTree size={21}/>فهرست مقاله <small>{number(headings.length)} بخش</small><ChevronDown size={18}/></summary>
      <ol>{headings.map(h=><li key={h.id}><a href={'#'+h.id}>{h.title}</a></li>)}</ol>
    </details>}
    <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{
      h2:({node,children})=><h2 id={'section-'+node?.position?.start.offset}>{children}
        {headings.length>1&&<a href="#contents" className="to-contents" aria-label="بازگشت به فهرست مقاله"><ArrowUp size={16}/></a>}</h2>,
      a:({href,children})=><a href={articleLink(href||'/')}>{children}</a>,
      table:({children})=><div className="table-scroll"><table>{children}</table></div>
    }}>{text}</Markdown>
  </article>
}
