import {useEffect,useState} from 'react'
import {Printer, RotateCcw, ClipboardList, CalendarDays} from 'lucide-react'
import {QRCodeSVG} from 'qrcode.react'
import {aftercare,domestic,handouts,origin} from './catalog'
import {CopyText,Page,Save} from './ui'
import './aftercare.css'

const animals=[...domestic,...handouts]
const empty={clinic:'',animal:'',care:'',watch:'',follow:''}
const slug=(id:string)=>id.split('/')[1]

export default function Aftercare({initial}:{initial:string}){
 const [id,select]=useState(initial)
 const [form,set]=useState(empty)
 const [today,date]=useState('')
 useEffect(()=>date(new Date().toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran',dateStyle:'long'})),[])
 const animal=animals.find(x=>slug(x.id)===id)
 const pdf=animal?.pdf?origin+'/downloads/'+animal.pdf:''
 const title=animal?.species||'سایر حیوانات'
 const details=[
  ['care','مراقبت در خانه'],['watch','مواردی که باید پیگیری شوند'],['follow','زمان ویزیت بعدی']
 ] as const
 const copy=[form.clinic,'برگهٔ پس از ویزیت · '+today,[title,form.animal].filter(Boolean).join(' · '),
   ...details.map(([key,label])=>form[key].trim()?label+'\n'+form[key]:''),
   pdf?'راهنمای عمومی مراقبت\n'+pdf:''].filter(Boolean).join('\n\n')
 function input(key:keyof typeof empty,label:string,example:string,rows=0){
   const attrs={value:form[key],placeholder:example,autoComplete:'off',spellCheck:false,
     onChange:(e:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>set({...form,[key]:e.target.value})}
   return <label key={key}>{label}{rows?<textarea {...attrs} rows={rows} maxLength={rows*150}/>:<input {...attrs} maxLength={85}/>}</label>
 }
 function reset(){
   if(Object.values(form).some(Boolean)&&!confirm('متن برگه پاک شود؟'))return
   set(empty);select('')
 }
 return <Page title={aftercare.title} action={<Save item={aftercare} label/>} back={['tools','ابزارهای بالینی']} desc="متن را برای صاحب حیوان بنویسید. با خروج از صفحه، نوشته‌ها پاک می‌شوند. نشانک فقط ابزار را ذخیره می‌کند.">
  <div className="care-layout">
    <section className="care-form">
      <div><h2><ClipboardList size={21}/>اطلاعات ویزیت</h2><button onClick={reset}><RotateCcw size={15}/>برگهٔ تازه</button></div>
      {input('clinic','دامپزشک یا مرکز درمانی','نام و راه تماس مرکز')}
      <div className="care-pair"><label>گونه<select value={animal?id:''} onChange={e=>select(e.target.value)}>
        <option value="">انتخاب گونه یا سایر</option>
        {animals.map(x=><option key={x.id} value={slug(x.id)}>{x.species}</option>)}
      </select></label>{input('animal','نام حیوان','اختیاری')}</div>
      {input('care',details[0][1],'توصیه‌های اختصاصی این ویزیت را وارد کنید.',4)}
      {input('watch',details[1][1],'در چه شرایطی با مرکز تماس بگیرند؟',2)}
      {input('follow',details[2][1],'تاریخ و ساعت یا بازهٔ مراجعه')}
    </section>
    <div className="care-preview">
      <div className="care-sheet">
        <div className="care-top"><div><strong>{form.clinic||'برگهٔ مراقبت'}</strong><span>پس از ویزیت · {today}</span></div><img src="/mark.svg" width="46" alt="وتوپدیا"/></div>
        <h2>{[animal?.species,form.animal].filter(Boolean).join(' · ')||'نام و گونهٔ حیوان'}</h2>
        {details.map(([key,label])=><div key={key} className={'care-row '+key}>
          <h3>{key==='follow'&&<CalendarDays size={18}/>}{label}</h3>
          {form[key].trim()?<p>{form[key]}</p>:<div className="writing-line"/>}
        </div>)}
        {pdf&&<div className="care-qr">
          <QRCodeSVG value={pdf} size={110} marginSize={4} title="راهنمای عمومی مراقبت"/>
          <div><b>راهنمای عمومی {title}</b><p>برای دریافت فایل، کد را با دوربین گوشی اسکن کنید.</p>
          <a target="_blank" rel="noreferrer" href={pdf}>باز کردن راهنما</a></div>
        </div>}
        <div className="care-sign"><span>مهر و امضای دامپزشک</span><b>vetopedia.ir</b></div>
      </div>
      <div className="care-actions"><button className="primary" onClick={()=>window.print()}><Printer size={18}/>چاپ یا ذخیره PDF</button>
        <CopyText value={copy}>کپی متن برگه</CopyText></div>
      <small>برای بررسی نهایی دامپزشک · {pdf?'کد QR فقط لینک عمومی راهنما را در بر دارد.':'این برگه بدون راهنمای عمومی چاپ می‌شود.'}</small>
    </div>
  </div>
 </Page>
}
