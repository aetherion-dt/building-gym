const assert = require('node:assert/strict')
const fs = require('node:fs'), vm=require('node:vm')
const {matchHours}=require('./evidence.js')
const load=(file,name)=>vm.runInNewContext(fs.readFileSync(__dirname+'/'+file,'utf8')+'\n'+name)
const units=load('units.js','measuredUnits')
const calendar=load('calendar-data.js','calendarData')
const sample=(time,t=23,h=43)=>[time,1,t,h,21]
const pair=(a,b)=>[{hours:a},{hours:b}]
const a=sample('2020-06-03T12')
const near=sample('2020-06-11T12',23.1)
assert.equal(matchHours(pair([a],[sample('2020-06-06T12'),sample('2020-06-04T11'),sample('2020-06-02T12')])).length,0)
assert.equal(matchHours(pair([a],[sample('2020-06-10T12',25.01),sample('2020-06-12T12',23,54)])).length,0)
assert.equal(matchHours(pair([a],[sample('2020-06-10T12',25,53)])).length,1)
assert.deepEqual(matchHours(pair([a],[sample('2020-06-04T12',22),near])),[[a,near]])
for (let k=0;k<2;k++){
 const site=units[k]
 for(const limit of [1,2,3]){
  const pairs=matchHours(site,limit)
  assert.equal(pairs.length,[[808,922,993],[578,619,637]][k][limit-1])
  const used=new Set()
  for(const [x,y] of pairs){
   assert(x[0]<y[0])
   assert.equal(x[0].slice(-2),y[0].slice(-2))
   assert(Math.abs(x[2]-y[2])<=limit+1e-9 && Math.abs(x[3]-y[3])<=10+1e-9)
   for(const row of [x,y]){
    assert(!used.has(row[0]))
    used.add(row[0])
   }
  }
 }
}
for(const [name,cohort] of Object.entries(calendar)){
 if(name==='records') continue
 assert.equal(cohort.all.days,cohort.weekend.days+cohort.holiday.days+cohort.workday.days)
 for(const r of Object.values(cohort)){
  assert(r.series>=r.improved+r.worse)
  assert(r.pooled.every(Number.isFinite)&&r.average.every(Number.isFinite))
 }
 assert.equal(cohort.workday.pooled[0],cohort.workday.pooled[1])
}
assert.equal(calendar.btest.holiday.series,977)
assert(calendar.pt13.holiday.pooled[1]>calendar.pt13.holiday.pooled[0])
console.log('Matched hours, weather limits, unique pairs, calendar coverage and regressions verified')
