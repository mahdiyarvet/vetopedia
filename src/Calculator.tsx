import { useId, useState } from 'react'
import { ArrowUpLeft, Calculator as CalculatorIcon, RotateCcw, ShieldCheck } from 'lucide-react'
import { convert, dose, infusion, parsePositive, weightChange } from './math'
import './calculator.css'

type Tool = 'dose' | 'infusion' | 'weight' | 'convert'
type Result = [label: string, value: number, unit: string]
type Field = [label: string, unit: string, alternative?: string]

const fields: Record<Exclude<Tool, 'convert'>, Field[]> = {
  dose: [['وزن حیوان', 'kg', 'g'], ['دوز تجویزی در هر نوبت', 'mg/kg'], ['غلظت نهایی دارو', 'mg/mL']],
  infusion: [['حجم کل مایع', 'mL'], ['مدت تزریق (ساعت)', 'h'], ['ضریب قطره روی ست سرم', 'gtt/mL']],
  weight: [['وزن قبلی', 'g', 'kg'], ['وزن فعلی', 'g', 'kg']],
}
const dimensions = [
  { label: 'جرم', units: ['kg', 'g', 'mg', 'mcg', 'lb', 'oz'] },
  { label: 'حجم', units: ['L', 'mL', 'µL'] },
  { label: 'دما', units: ['C', 'F'] },
]
type Method = { formula: string, check?: string, source?: string, url?: string }
const methods: Record<Exclude<Tool, 'convert'>, Method> = {
  dose: {
    formula: 'وزن به کیلوگرم را در دوز تجویزی ضرب کنید. برای محاسبهٔ حجم، مقدار دارو را بر غلظت نهایی تقسیم کنید.',
    check: 'این ابزار دوز پیشنهاد نمی‌دهد. پیش از مصرف، دوز مناسب گونه، واحد وزن و غلظت فرآورده را با نسخه و برچسب دارو تطبیق دهید.',
    source: 'دانشگاه ایالتی یوتا',
    url: 'https://vetmed.usu.edu/student-success-center/academic-and-learning-support/veterinary-medical-math',
  },
  infusion: {
    formula: 'حجم را بر مدت تزریق به ساعت تقسیم کنید. برای به‌دست‌آوردن قطره در دقیقه، نرخ ساعتی را در ضریب قطره ضرب و بر ۶۰ تقسیم کنید.',
    check: 'حجم و مدت را از دستور دامپزشک و ضریب قطره را از بسته‌بندی ست بخوانید. نرخ نهایی را پیش از شروع کنترل کنید.',
    source: 'دانشگاه بریستول',
    url: 'https://www.bristol.ac.uk/media-library/sites/vetscience/documents/clinical-skills/IV%20Fluid%20Therapy%20Calculations.pdf',
  },
  weight: {
    formula: 'وزن قبلی را از وزن فعلی کم کنید. برای محاسبهٔ درصد تغییر، اختلاف را بر وزن قبلی تقسیم و در ۱۰۰ ضرب کنید.',
  },
}

function unitLabel(unit: string) {
  return unit === 'C' || unit === 'F' ? '°' + unit : unit
}

function parseValue(raw: string, conversion: boolean, temperature: boolean) {
  const text = raw.trim().replace(/[۰-۹٠-٩]/g, c => String(c.charCodeAt(0) & 15)).replaceAll('٫', '.')
  // Avoid accepting inputs whose decimal precision is lost in JS numbers.
  if (text.replace(/\D/g, '').replace(/^0+/, '').length > 15 || text.length > 40) return null
  const negative = temperature && /^[-−]/.test(text)
  const unsigned = negative ? text.slice(1) : text
  if (conversion && /^(?:0+(?:\.0+)?|\.0+)$/.test(unsigned)) return 0
  const parsed = parsePositive(unsigned)
  return negative && parsed !== null ? -parsed : parsed
}

const format = new Intl.NumberFormat('en-US', { useGrouping: false, maximumSignificantDigits: 8 })

function display(value: number) {
  const magnitude = Math.abs(value)
  if (magnitude >= 1e10 || (magnitude > 0 && magnitude < 1e-8)) {
    const [digits, power] = Number(value.toPrecision(8)).toExponential().split('e')
    return <>{digits} × 10<sup>{Number(power)}</sup></>
  }
  return format.format(value)
}

function calculate(type: Tool, [a, b, c]: number[], units: string[], to: string): Result[] {
  switch (type) {
    case 'dose': {
      const { mg, ml } = dose(convert(a, units[0], 'kg'), b, c)
      return [['مقدار دارو در هر نوبت', mg, 'mg'], ['حجم در هر نوبت', ml, 'mL']]
    }
    case 'infusion': {
      const { mlPerHour, dropsPerMinute } = infusion(a, b, c)
      return [['نرخ تزریق ساعتی', mlPerHour, 'mL/h'], ['قطره در دقیقه', dropsPerMinute, 'gtt/min']]
    }
    case 'weight': {
      // Remove binary conversion noise for equal weights like 1.001 kg and 1001 g.
      const initial = Number(convert(a, units[0], 'g').toPrecision(15))
      const final = Number(convert(b, units[1], 'g').toPrecision(15))
      const { grams, percent } = weightChange(initial, final)
      const label = grams > 0 ? 'افزایش وزن' : grams < 0 ? 'کاهش وزن' : 'بدون تغییر'
      return [[label, grams, 'g'], ['درصد تغییر وزن', percent, '%']]
    }
    case 'convert':
      return [['مقدار تبدیل‌شده', convert(a, units[0], to), to]]
  }
}

function ToolForm({ type }: {type: Tool}) {
  const id = useId()
  const [dimension, setDimension] = useState(0)
  const options = dimensions[dimension].units
  const isConverter = type === 'convert'
  const temperature = isConverter && dimension === 2
  const inputs: Field[] = type === 'convert' ? [['مقدار ورودی', options[0]]] : fields[type]
  const [raw, setRaw] = useState<string[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [destination, setDestination] = useState('')
  const [cleared, setCleared] = useState<number | null>(null)
  const units = inputs.map((field, i) => selected[i] ?? field[1])
  const to = destination || options[1]
  const values = inputs.map((_, i) => parseValue(raw[i] ?? '', isConverter, temperature))
  const errors = values.map((value, i) => value === null && !!raw[i]?.trim())
  const complete = values.every((value): value is number => value !== null)
  let results: Result[] = []
  let message = errors.some(Boolean) ? 'مقدارهای مشخص‌شده را اصلاح کنید.' : 'برای محاسبه، همهٔ مقدارها را وارد کنید.'
  if (complete) {
    try {
      results = calculate(type, values, units, to)
    } catch {
      message = 'اعداد خارج از محدودهٔ محاسبه‌اند. مقدارها و واحدها را بررسی کنید.'
    }
  }
  const method = type === 'convert' ? null : methods[type]
  const formula = method?.formula ?? (temperature
    ? '°F = (°C × 1.8) + 32'
    : '1 ' + units[0] + ' = ' + format.format(convert(1, units[0], to)) + ' ' + to)

  function reset(nextDimension = 0) {
    setDimension(nextDimension)
    setRaw([])
    setSelected([])
    setDestination('')
    setCleared(null)
  }

  function changeUnit(index: number, unit: string) {
    setSelected(units.map((old, i) => index === i ? unit : old))
    if (raw[index]) {
      setRaw(raw.map((old, i) => index === i ? '' : old))
      setCleared(index)
    }
    if (isConverter && unit === to) setDestination(units[0])
  }

  return <section className="calc-grid" data-tool={type} dir="rtl" aria-label="محاسبه‌گر">
    <div className="calc-panel">
      <div className="calc-top">
        <h2 className="calc-title">مقادیر ورودی</h2>
        <button type="button" className="calc-reset" onClick={() => reset()}>
          <RotateCcw size={15} aria-hidden /> پاک کردن
        </button>
      </div>
      {isConverter && <label className="calc-field">
        نوع تبدیل
        <select className="calc-select" value={dimension} onChange={event => reset(Number(event.target.value))}>
          {dimensions.map(({label}, i) => <option key={label} value={i}>{label}</option>)}
        </select>
      </label>}
      {inputs.map(([label, unit, secondary], i) => {
        const choices = isConverter ? options : secondary ? [unit, secondary] : null
        const fieldId = id + '-input-' + i
        return <div key={fieldId} className="calc-field">
          <label htmlFor={fieldId}>{label}</label>
          <div className={'calc-entry' + (errors[i] ? ' calc-invalid' : '')} dir="ltr">
            <input id={fieldId} className="calc-number" type="text" inputMode={temperature ? 'text' : 'decimal'}
              dir="ltr" autoComplete="off" spellCheck={false} value={raw[i] ?? ''}
              enterKeyHint={i===inputs.length-1?'done':'next'}
              onKeyDown={event=>{
                if(event.key!=='Enter'||event.nativeEvent.isComposing)return
                event.preventDefault()
                const next=document.getElementById(id+'-input-'+(i+1))
                if(next)next.focus()
                else if(results.length)document.getElementById(id+'-summary')?.focus()
              }}
              aria-invalid={errors[i]} aria-describedby={fieldId + '-info'}
              onChange={event => {
                setRaw(inputs.map((_, j) => i === j ? event.target.value : raw[j] ?? ''))
                if (cleared === i) setCleared(null)
              }} />
            {choices ? <select aria-label={'واحد ' + label} className="calc-unit calc-choice" value={units[i]}
              onChange={event => changeUnit(i, event.target.value)}>
              {choices.map(u => <option value={u} key={u}>{unitLabel(u)}</option>)}
            </select> : <span className="calc-unit">{unit}</span>}
          </div>
          <div id={fieldId + '-info'} aria-live="polite">
            <span className="calc-a11y">واحد {unitLabel(units[i])}</span>
            {errors[i] && <span className="calc-error">
              {temperature ? 'یک عدد معتبر' : isConverter ? 'عدد صفر یا مثبت' : 'یک عدد مثبت'} با حداکثر ۱۵ رقم و بدون جداکنندهٔ هزارگان وارد کنید.
            </span>}
            {cleared === i && <span className="calc-help">واحد تغییر کرد. مقدار را دوباره وارد کنید.</span>}
          </div>
        </div>
      })}
      {isConverter && <label className="calc-field">
        واحد مقصد
        <select className="calc-select" dir="ltr" value={to} onChange={event => setDestination(event.target.value)}>
          {options.filter(unit => unit !== units[0]).map(u => <option key={u} value={u}>{unitLabel(u)}</option>)}
        </select>
      </label>}
      {results.length>0&&<button className="primary jump-result" onClick={()=>document.getElementById(id+'-summary')?.focus()}>دیدن نتیجهٔ محاسبه</button>}
      <p className="calc-help">اعداد فارسی و انگلیسی پذیرفته می‌شوند. برای اعشار از «٫» یا «.» استفاده کنید.</p>
    </div>
    <div className="calc-panel calc-summary" tabIndex={-1} id={id+'-summary'} data-ready={results.length>0}>
      <h2 className="calc-title"><CalculatorIcon size={20} aria-hidden /> نتیجه محاسبه</h2>
      <div className="calc-output" role="status" aria-live="polite" aria-atomic="true">
        {results.length ? results.map(([label, value, unit]) =>
          <div key={label} className="calc-row">
            <span>{label}</span>
            <bdi dir="ltr" className="calc-value">{display(value)} <span className="calc-suffix">{unitLabel(unit)}</span></bdi>
          </div>) : <p className="calc-status">{message}</p>}
      </div>
      <div className="calc-notes">
        <h3 className="calc-heading">{isConverter ? 'رابطهٔ تبدیل' : 'روش محاسبه'}</h3>
        <p dir={isConverter ? 'ltr' : 'rtl'} className="calc-formula">{formula}</p>
        {method?.source && <a className="calc-link" href={method.url} target="_blank" rel="noopener noreferrer">
          منبع محاسبه، {method.source}<ArrowUpLeft size={15} aria-hidden />
        </a>}
      </div>
    </div>
    {method?.check && <p className="calc-review"><ShieldCheck size={19} aria-hidden />{method.check}</p>}
  </section>
}

export default function Calculator({type}: {type: Tool}) {
  // Remount between tools so values never carry over to a different clinical quantity.
  return <ToolForm key={type} type={type}/>
}
