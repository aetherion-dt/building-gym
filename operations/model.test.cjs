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
