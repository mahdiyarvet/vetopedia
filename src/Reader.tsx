import {useEffect, useState} from 'react'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {lookup,origin,type Item} from './catalog'

function articleLink(href:string){
  const slug=href.replace(/\/$/,'').split('/').pop()
  let key=''
  if(href.startsWith('/articles/'))key='article/'+slug
  if(href.startsWith('/books/'))key=slug?.startsWith('care-guide-')?'guide/'+slug.slice(11):'book/'+slug
  return lookup.has(key)?'#/'+key:origin+href
}
export default function Reader({item}:{item:Item}){
  const [text,set]=useState<string>()
  useEffect(()=>{
    const controller=new AbortController()
    fetch('/reading/'+item.id.slice(8)+'.json',{signal:controller.signal})
      .then(resp=>resp.json()).then(data=>set(data.markdown))
      .catch(()=>{if(!controller.signal.aborted)set('')})
    return ()=>controller.abort()
  },[item.id])
  if(text===undefined)return <p>در حال دریافت متن…</p>
  if(!text)return <div className="note">متن مقاله در دسترس نیست. از دکمهٔ «مشاهده در منبع» استفاده کنید.</div>
  return <article className="prose reader">
    <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{
      a:({href,children})=><a href={articleLink(href||'/')}>{children}</a>,
      table:({children})=><div className="table-scroll"><table>{children}</table></div>
    }}>{text}</Markdown>
  </article>
}
