const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const test=require('node:test')
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8')
const d=vm.runInNewContext(read('data.js')+';JSON.stringify(schoolData)')
const {date,rooms,unit,count,co2,temp,meter}=JSON.parse(d)
test('Matched classrooms and complete five-minute readings',()=>{
 assert.deepEqual([date,unit,count,rooms],['2020-11-11','SV08',22,['137','139','140']])
 for(const rows of [co2,temp]){
  assert.equal(rows.length,288)
  assert.ok(rows.every(r=>r.length===3&&r.every(Number.isFinite)))
 }
 assert.deepEqual(co2[165],[806,1189,671])
 assert.deepEqual(temp[165],[23.4,23.5,24.3])
})
test('Hourly register differences include next midnight and reconcile',()=>{
 assert.equal(meter.length,25)
 assert.ok(meter.every(Number.isFinite))
 const delta=meter.slice(1).map((x,i)=>Math.round(100*(x-meter[i])))
 assert.ok(delta.every(x=>x>=0))
 assert.equal(delta.reduce((a,b)=>a+b),11621)
 assert.equal(Math.max(...delta),925)
})
test('Jump indices use first tied peak and start of meter interval',()=>{
 const logic=read('school.js').split('const d=schoolData')[1].split('const colors')[0]
 const actual=vm.runInNewContext('const d='+d+logic+';JSON.stringify(jumps)')
 assert.deepEqual(JSON.parse(actual),[165,97,108])
})
