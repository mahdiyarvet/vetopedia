import assert from 'node:assert/strict'
import test from 'node:test'
import {clinical,problems} from '../src/clinical.ts'
import {lookup} from '../src/catalog.ts'
const exists=id=>lookup.has(id)
// Invented values, only to exercise the rules
const good={uses:['نمونه'],cautions:[],doses:[{species:'گونهٔ نمونه',dose:'1 mg/kg',route:'خوراکی',interval:'نمونه',source:1}],sources:[{title:'منبع نمونه'}],reviewer:'نمونه',reviewed:'2026-01-01'}

test('every published clinical record is complete and sourced',()=>{
  for(const [id,record] of Object.entries(clinical))assert.deepEqual(problems(id,record,exists),[],id)
})
test('a complete record passes',()=>assert.deepEqual(problems('meloxicam',good,exists),[]))
test('a record without source, unit, reviewer, date or medicine is refused',()=>{
  const bad=change=>problems('meloxicam',{...good,...change},exists).length>0
  assert.ok(problems('no-such-drug',good,exists).length)
  assert.ok(bad({sources:[]}))
  assert.ok(bad({sources:[{title:'x',url:'javascript:alert(1)'}]}))
  assert.ok(bad({reviewer:' '}))
  assert.ok(bad({reviewed:'2026-13-45'}))
  assert.ok(bad({doses:undefined}))
  for(const change of [{source:2},{source:0},{dose:'1'},{dose:''},{route:''},{interval:''},{species:''}])assert.ok(bad({doses:[{...good.doses[0],...change}]}),JSON.stringify(change))
})
