import {use, type ComponentType} from 'react'
import {articleText, settled} from './reading'
// Screens that load on their own. Unlike React.lazy they can be made ready first, so a prepared page never blinks back to "loading".
function later<P extends object>(load:()=>Promise<{default:ComponentType<P>}>){
  let screen:Promise<ComponentType<P>>|undefined
  const ready=()=>screen??=settled(load().then(m=>m.default))
  // A missing file means the site has been updated since this page was opened: the server has the new page
  const orReload=()=>{const wait=ready();wait.catch(()=>{if(typeof location!=='undefined')location.reload()});return wait}
  return Object.assign((props:P)=>{const Screen=use(orReload());return <Screen {...props}/>},{ready})
}
export const Detail=later(()=>import('./Details'))
export const Credits=later(()=>import('./Credits'))
export const VetRef=later(()=>import('./VetRef'))
export const Aftercare=later(()=>import('./Aftercare'))
export const Account=later(()=>import('./Account'))
export const Reader=later(()=>import('./Reader'))

/** Fetches what the page at this path is made of. */
export async function prepare(path:string){
  if(path==='account')await Account.ready()
  if(path==='credits')await Credits.ready()
  if(path==='vetref')await VetRef.ready()
  if(path==='aftercare')await Aftercare.ready()
  if(/^(drug|article|guide|book|species|calc)\//.test(path))await Detail.ready()
  if(path.startsWith('article/')){
    const [,text]=await Promise.all([Reader.ready(),articleText(path.slice(8))])
    if(!text)throw Error('No text for '+path)
  }
}
