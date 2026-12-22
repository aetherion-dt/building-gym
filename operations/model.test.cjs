const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const src=['geometry.js','model.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n')
const {rooms,day,defaults,economics,stepAir,heatStep,workdayForecast,skyAt}=vm.runInNewContext(src+'\n;({rooms,day,defaults,economics,stepAir,heatStep,workdayForecast,skyAt})')
assert.equal(rooms.length,24)
assert.equal(new Set(rooms.map(r=>r.id)).size,24)
const config=defaults(),run=day(config)
const room=run.history.get(52)
assert.equal(room[129].reserved,true)
assert.equal(room[130].returned,true)
assert.equal(room[130].output,0)
assert.equal(day({...config,release:false}).history.get(52)[134].output,30)
assert.equal(room[369].people,null)
assert.equal(room[369].output,100)
assert.equal(room[369].ach,6)
assert.equal(room[369].returned,false)
const repaired=day({...config,repair:369}).history.get(52)
assert.equal(repaired[368].people,null)
assert.equal(repaired[369].people,9)
assert.ok(repaired[369].output<100)
assert.ok(run.energy<run.calendar&&run.calendar<run.base)
assert.equal(run.calendar,25.5)
assert.ok(day({...config,cloud:true}).energy>run.energy)
assert.ok(Math.abs(day({...config,smart:false}).energy-run.base)<1e-8)
assert.equal(stepAir(420,0,100,3),420)
assert.ok(room[328].co2<room[328].baseCO2)
for(const [id,series] of run.history){
 const r=rooms.find(x=>x.id===id)
 assert.equal(series.length,661)
 for(const s of series){
  assert.ok(s.output>=0&&s.output<=100&&s.co2>=420)
  assert.ok(s.people===null||s.people<=r.size)
  if(s.people!==0)assert.ok(s.output>0&&!s.returned)
 }
}
const cash=economics(10,1500000,160,250,80000,0)
assert.equal(cash.net,320000)
assert.equal(cash.npv,100000)
assert.equal(economics(0,1500000,160,250,80000,5).payback,null)
assert.ok(economics(10,1500000,160,250,80000,5).npv<0)
console.log('Passed room transitions, energy, CO2 and cash flow checks')

const seed={room:52,temperature:23.8,co2:1962}
const seeded=day({...config,seed})
const start=seeded.history.get(52)[0]
assert.equal(start.temperature,seed.temperature)
assert.equal(start.freeTemp,seed.temperature)
assert.equal(start.co2,seed.co2)
assert.equal(start.baseCO2,seed.co2)
assert.equal(start.ach,6)
for(const [id,rows] of run.history){
 if(id!==52)assert.deepEqual(seeded.history.get(id),rows)
}
const unconditioned=day({...config,conditioning:false})
for(const rows of unconditioned.history.values()){
 for(const sample of rows){
  assert.equal(sample.hvac,0)
  assert.equal(sample.temperature,sample.freeTemp)
 }
}
const zone={area:40}
assert.equal(heatStep(zone,22,22,.5,0,0,0,true).next,22)
assert.equal(heatStep(zone,20,20,1,4,40,0,false).gains,340)
assert.ok(heatStep(zone,22,0,6,0,0,0,false).next<heatStep(zone,22,0,.5,0,0,0,false).next)
function sampleForecast(firstHour){
 const units={air_temperature:'celsius',cloud_area_fraction:'%'}
 const meta={updated_at:new Date(firstHour-3600000).toISOString(),units}
 const timeseries=Array.from({length:12},(_,i)=>({
  time:new Date(firstHour+i*3600000).toISOString(),
  data:{instant:{details:{air_temperature:i,cloud_area_fraction:10+i}}}
 }))
 return {properties:{meta,timeseries}}
}
const winter=Date.UTC(2026,11,22,6)
const weather=sampleForecast(winter)
const forecast=workdayForecast(weather,winter-1)
assert.equal(forecast.day,'2026-12-22')
assert.equal(skyAt(30,{forecast}).temp,.5)
assert.equal(skyAt(660,{forecast}).cover,21)
assert.equal(skyAt(660,{forecast}).light,0)
assert.ok(skyAt(240,{forecast}).light>0)
assert.notEqual(day({...config,forecast}).energy,run.energy)
assert.throws(()=>workdayForecast(weather,winter+12*3600000),/Invalid forecast/)
const summer=Date.UTC(2026,6,1,5)
assert.equal(workdayForecast(sampleForecast(summer),summer-1).points[0].ms,summer)
weather.properties.timeseries.pop()
assert.throws(()=>workdayForecast(weather,winter-1),/Incomplete/)
weather.properties.timeseries[0].data.instant.details.cloud_area_fraction=101
assert.throws(()=>workdayForecast(weather,winter-1),/Invalid hour/)
console.log('Passed room isolation, heat balance, daylight, weather validation and interpolation checks')

const {electric,energyLedger}=vm.runInNewContext(src+'\n;({electric,energyLedger})')
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8, [a,b].join(' != '))
near(electric(50,1200,3,4).total,450)
near(electric(50,-1200,3,4).total,350)
const report=energyLedger(run)
near(report.daily.active.lights,run.energy)
near(report.daily.reference.lights,run.calendar)
near(energyLedger(run,'full').daily.reference.lights,run.base)
near(report.hours[report.peakHour].peak,Math.max(...report.power))
near(report.power.reduce((a,b)=>a+b)/60000,report.daily.active.total)
assert.equal(report.power.length,660)
for(const mode of ['active','reference']){
 for(const k of ['lights','heat','cool','total']){
  near(report.hours.reduce((n,h)=>n+h[mode][k],0),report.daily[mode][k])
 }
}
const all=energyLedger(day({...config,smart:false}),'full')
near(all.daily.reference.total,all.daily.active.total)
near(energyLedger(unconditioned).daily.active.total,unconditioned.energy)
const cold=energyLedger(day({...config,forecast}))
assert.ok(cold.daily.active.heat>cold.daily.reference.heat)
near(energyLedger(run,'schedule',6,3.5).daily.active.heat,report.daily.active.heat/2)
assert.throws(()=>energyLedger(run,'full',0,2),/Invalid COP/)
assert.throws(()=>energyLedger(run,'schedule',4,NaN),/Invalid COP/)
console.log('Passed thermal and electrical units, baselines, peak, COP and hourly reconciliation')

const seasonal=fs.readFileSync(path.join(__dirname,'season-data.js'),'utf8')
const {records,meters,observedDay}=vm.runInNewContext(src+'\n'+seasonal+'\n;({...seasonData, observedDay})')
assert.equal(records.length,365)
let days=0,annual=0,booking=0
for(const [i,row] of records.entries()){
 const forecast=observedDay(row)
 const at=new Date(Date.UTC(2025,0,i+1))
 assert.equal(forecast.day,at.toISOString().slice(0,10))
 assert.ok([5,6].includes(new Date(row[0]*1000).getUTCHours()))
 if(at.getUTCDay()>0&&at.getUTCDay()<6){
  days++
  annual+=row[3].slice(0,3).reduce((a,b)=>a+b)
  booking+=row[3].slice(3).reduce((a,b)=>a+b)
 }
 if(at.getUTCDate()===1){
  const replay=energyLedger(day({...defaults(),forecast}))
  const components=['lights','heat','cool']
  components.forEach((k,j)=>{
   assert.equal(row[3][j],Math.round(replay.daily.active[k]*1000))
   assert.equal(row[3][j+3],Math.round(replay.daily.reference[k]*1000))
  })
 }
}
assert.equal(days,261)
assert.equal(annual,27400226)
assert.equal(booking,30082566)
assert.throws(()=>observedDay([0,[20],[]]),/Incomplete/)
for(const [i,samples] of meters.entries()){
 const mae=k=>samples.reduce((s,r)=>s+Math.abs(r[1]-r[k]),0)/samples.length
 assert.equal(samples.length,i?267:265)
 assert.equal(mae(2).toFixed(1),i?'44.1':'103.8')
 const later=samples.filter(r=>r[0]>='2025-01-01')
 assert.ok(samples.every(r=>r[6]<4?r[7]===1:[0,2].includes(r[7])))
 assert.equal(later.length,i?89:97)
 const score=k=>later.reduce((s,r)=>s+Math.abs(r[1]-r[k]),0)/later.length
 assert.ok(score(2)<score(3)&&score(2)<score(4))
 assert.ok(samples.every(r=>r[6]<3?r[5]===2:[0,1].includes(r[5])))
 const spring=samples.filter(r=>r[0]>='2025-04-01')
 assert.equal(spring.length,i?44:56)
 assert.equal((spring.reduce((sum,r)=>sum+Math.abs(r[1]-r[2]),0)/spring.length).toFixed(1),i?'92.9':'82.6')
 assert.equal(mae(4).toFixed(1),i?'49.3':'131.8')
 assert.equal(mae(3).toFixed(1),i?'53.9':'124.6')
}
console.log('Passed calendar, monthly replays, component totals and paired forecast errors')

const {lightingWindows,trialLighting}=vm.runInNewContext(src+'\n;({lightingWindows,trialLighting})')
for(const smart of [true,false]){
 const policy={...defaults(),smart}
 const before=day(policy)
 for(const wait of [5,10,15,20]){
  const after=day(policy,wait)
  const trial=trialLighting(before,policy,wait,3,3.5)
  const {events,wattHours,lights,net,offline}=trial
  near(events.reduce((sum,e)=>sum+e.after,0),lights)
  near(offline,133)
  const ledger=energyLedger(after)
  near(net,(energyLedger(before).daily.active.total-ledger.daily.active.total)*1000)
  if(wait===10){
   assert.equal(events.length,smart?75:147)
   near(wattHours,smart?801.15:28630)
   near(lights,smart?136.65:24345)
   if(smart){
    assert.deepEqual([events[0].room,events[0].start,events[0].end],[106,352,370])
    assert.ok(after.history.get(106)[361].watts>0)
    assert.equal(after.history.get(106)[362].watts,0)
   }
  }
  let total=0
  for(const [id,history] of before.history){
   let count=0
   for(let i=0;i<660;i++){
    const current=history[i],revised=after.history.get(id)[i]
    count=current.people===0&&current.watts>0&&!current.lost?count+1:0
    assert.equal(revised.watts,count>wait?0:current.watts)
    if(current.lost)assert.equal(revised.output,100)
    assert.equal(current.ach,revised.ach)
    assert.equal(current.co2,revised.co2)
    assert.equal(current.reserved,revised.reserved)
    total+=(current.watts-revised.watts)/60
   }
  }
  near(total,lights)
 }
}
assert.throws(()=>day(defaults(),0))
assert.throws(()=>lightingWindows(run,-1))
console.log('Passed vacancy windows, outage resets, closed intervals and thermal replay')
