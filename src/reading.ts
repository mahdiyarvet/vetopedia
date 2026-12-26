// Article text, one file each. The build swaps the source for the files on disk.
let load=async(name:string):Promise<string>=>{
  const reply=await fetch('/reading/'+name+'.json')
  if(!reply.ok)throw Error(String(reply.status))
  return (await reply.json()).markdown
}
export const readFrom=(source:typeof load)=>{load=source}
/** Marks a finished promise the way React's use() does, so that it is read at once instead of waiting a turn. */
export function settled<T>(promise:Promise<T>){
  const p=promise as Promise<T>&{status?:string,value?:T}
  p.then(value=>{p.status='fulfilled';p.value=value},()=>{})
  return p
}
const texts=new Map<string,Promise<string>>(),failed=new Set<string>()
export function articleText(name:string){
  let text=texts.get(name)
  if(!text){
    text=settled(load(name).catch(()=>{failed.add(name);return ''}))
    texts.set(name,text)
  }
  return text
}
export function retryFailed(){
  for(const name of failed)texts.delete(name)
  failed.clear()
}
