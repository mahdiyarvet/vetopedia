import records from './data/clinical.json' with { type: 'json' }
// Dosing and cautions, written by a veterinarian. Nothing is shown for a medicine without a record. See docs/clinical-records.md
export type Dose={species:string,dose:string,route:string,interval:string,use?:string,source:number}
export type Clinical={uses:string[],cautions:string[],doses:Dose[],sources:{title:string,url?:string}[],reviewer:string,reviewed:string}
export const clinical=records as Record<string,Clinical>

/** Every reason a record may not be published. The tests and the build both ask. */
export function problems(id:string,record:Partial<Clinical>,exists:(id:string)=>boolean){
  const said:string[]=[]
  const filled=(x:unknown)=>typeof x==='string'&&x.trim()!==''
  if(!exists('drug/'+id))said.push('دارویی با این شناسه نیست')
  for(const list of ['uses','cautions','doses','sources'] as const)if(!Array.isArray(record[list]))said.push('فهرست '+list+' نوشته نشده')
  if(!record.sources?.length)said.push('منبع ندارد')
  record.sources?.forEach((s,i)=>{if(!filled(s.title))said.push(`منبع ${i+1} نام ندارد`);if(s.url!==undefined&&!/^https:\/\//.test(s.url))said.push(`نشانی منبع ${i+1} درست نیست`)})
  record.doses?.forEach((d,i)=>{
    for(const key of ['species','dose','route','interval'] as const)if(!filled(d[key]))said.push(`${key} در دوز ${i+1} خالی است`)
    if(filled(d.dose)&&!/[a-zµ]/i.test(d.dose))said.push(`دوز ${i+1} واحد ندارد`)
    if(!record.sources?.[d.source-1])said.push(`دوز ${i+1} به منبعی وصل نیست`)
  })
  if(!filled(record.reviewer))said.push('نام دامپزشک بازبین نوشته نشده')
  if(!/^\d{4}-\d{2}-\d{2}$/.test(record.reviewed??'')||Number.isNaN(Date.parse(record.reviewed!)))said.push('تاریخ بازبینی درست نیست')
  return said
}
