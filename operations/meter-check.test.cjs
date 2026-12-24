'use strict'
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8')
const {heatStep,seasonData}=vm.runInNewContext(['geometry.js','model.js','season-data.js'].map(read).join('\n')+'\n;({heatStep,seasonData})')
const units=vm.runInNewContext(read('units.js')+'\nmeasuredUnits')
const {meterSites,meterRows,between,runningHours,simulateMeter,meterError,hourProfile,windowErrors,weekTotals,timeMatch,plainAverage,coldDays,fourWeekError}=require('./meter-check.js')
const near=(a,b,limit=.05)=>assert(Math.abs(a-b)<=limit,a+' is not within '+limit+' of '+b)

// Error arithmetic on a made-up meter.
const hour=(t,kw,outdoor=20)=>{const stamp=new Date(Date.UTC(2021,5,1,t)).toISOString().slice(0,13);return [stamp,kw,outdoor,50,22]}
const flat=meterRows(Array.from({length:28*24},(_,t)=>hour(t,2)))
const scored=(rows,f)=>rows.map(r=>({...r,model:f(r)}))
assert.equal(meterError(scored(flat,r=>r.kw)).hourly,0)
near(meterError(scored(flat,()=>2.2)).bias,10,1e-9)
const swing=meterError(scored(flat,r=>r.hour%2?3:1))
near(swing.bias,0,1e-9);near(swing.hourly,50,1e-9);near(swing.cv,50,1e-9)
near(windowErrors(scored(flat,()=>2.2),28).worst,10,1e-9)
assert.equal(windowErrors(scored(flat.slice(0,600),()=>2.2),28),null)

// Weeks with too few hours stay unjudged, also at the end of the period.
const patchy=scored(flat,()=>2).filter(r=>r.t<flat[0].t+168||r.t>=flat[0].t+168+60)
const weeks=weekTotals(patchy,['2021-06-01','2021-06-25'])
assert.deepEqual(weeks.map(w=>w.judged),[true,false,true,false])
assert.equal(weeks[1].n,108)

// A three-hour delay between temperature and power is found.
const daily=t=>Math.sin((t-9)*Math.PI/12)
assert.equal(timeMatch(meterRows(Array.from({length:480},(_,t)=>hour(t,5+daily(t-3),20+8*daily(t))))).best.lag,3)
assert.equal(timeMatch(meterRows(Array.from({length:480},(_,t)=>hour(t,5+daily(t),20+8*daily(t))))).best.lag,0)

const shown=[]
for(const site of meterSites){
 const all=meterRows(units[site.file][1].hours),learn=between(all,site.learn),test=between(all,site.test)
 // Tuning weeks and scored weeks never share an hour.
 assert(learn.at(-1).t<test[0].t)
 const quarter=learn.filter((_,i)=>i%24<24)
 for(const mode of ['office','learned','log']){
  const q=site.fit[mode],running=runningHours(learn,mode),rows=simulateMeter(test,q,running,heatStep)
  assert.equal(rows.length,test.length)
  assert(rows.every(r=>Number.isFinite(r.model)&&r.model>=0))
  // Doubling the scored meter must not move the model, except through the run log.
  if(mode!=='log'){
   const doubled=simulateMeter(test.map(r=>({...r,kw:2*r.kw})),q,running,heatStep)
   assert(doubled.every((r,i)=>r.model===rows[i].model))
  }
  // The shipped constants sit at a minimum of the tuning weeks.
  const loss=x=>simulateMeter(quarter,x,runningHours(learn,mode),heatStep).reduce((s,r)=>s+(r.model-r.kw)**2,0)
  const base=loss(q),limits={area:[20,3000],on:[0,120],off:[0,60],ach:[.3,6],set:[16,28],fan:[0,3]},step={area:15,on:3,off:3,ach:.3,set:.5,fan:.3}
  for(const k of Object.keys(step))for(const sign of [-1,1]){
   const v=q[k]+sign*step[k]
   if(v<limits[k][0]||v>limits[k][1])continue
   assert(loss({...q,[k]:v})>=base*.9995,site.file+' '+mode+' '+k)
  }
  if(mode==='learned')shown.push(windowErrors(rows,28))
  const e=meterError(rows),expected={'1office':[-29,53.9],'1learned':[-4,46.4],'1log':[3.6,33.3],'0office':[-54,81],'0learned':[-21.3,68.4],'0log':[-6.3,35]}[site.file+mode]
  near(e.bias,expected[0]);near(e.hourly,expected[1])
  const [weekday,weekend]=[0,1].map(k=>hourProfile(rows,k))
  assert.equal(weekday.concat(weekend).reduce((s,h)=>s+h.n,0),rows.length)
 }
 // The plain average uses tuning weeks only as well.
 const plain=plainAverage(learn,test)
 assert(plainAverage(learn,test.map(r=>({...r,kw:0}))).every((r,i)=>r.model===plain[i].model))
}
// The error printed beside every saving is the one measured here.
assert.deepEqual(fourWeekError.typical,shown.map(w=>Math.round(w.typical)).sort((a,b)=>a-b))
assert.equal(fourWeekError.worst,Math.round(Math.max(...shown.map(w=>w.worst))))

// Heating stays unverified: the model rises on cold days, both meters do not.
const [model,a,b]=coldDays(seasonData.records,seasonData.meters)
assert(model.cold>3*model.warm&&a.cold<1.2*a.warm&&b.cold<b.warm)
assert([model,a,b].every(r=>Math.min(...r.days)>=19))
console.log('Passed error arithmetic, coverage, time shift, tuning split and shipped constants')
