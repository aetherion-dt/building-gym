const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const src=['geometry.js','model.js','season-data.js','meeting/simulation.js','meeting/day-records.js','meeting/daily.js']
 .map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')
const {blindDay:m,blindRecords:records}=vm.runInNewContext(src+'\n;({blindDay,blindRecords})',{Math,Date,Array,Number,Float64Array,Object,Map})
test('24-hour station inputs match the existing local workday archive',()=>{
 for(const invalid of [null,3,-1,.5])assert.throws(()=>m.solve(invalid,'ifc'))
 for(const invalid of ['0',360,null])assert.throws(()=>m.solve(0,invalid))
 for(const damage of [d=>d[1].pop(),d=>d[2][20]=70,d=>d[1][12]++,d=>d[0]+=3600]){
  const sample=JSON.parse(JSON.stringify(records))
  damage(sample[0])
  assert.throws(()=>m.solve(0,'ifc',sample))
 }
})
test('three fixed levels and 1,120 distinct hourly plans with at most three changes',()=>{
 const set=new Set()
 for(const row of m.candidates()){
  assert.equal(row.length,24)
  set.add(row.join(','))
  const changes=row.flatMap((v,i)=>i&&v!==row[i-1]?[i]:[])
  assert.ok(changes.length<=3)
  assert.ok(changes.every(h=>h>=6&&h<=20))
  if(changes.length)assert.equal(row[0]+row[23],200)
 }
 assert.equal(set.size,1123)
})
test('hourly selection replays through all 1,440 minutes with independent room temperatures',()=>{
 for(const weather of [0,1,2])for(const bearing of ['ifc',0,90,180,270]){
  const solution=m.solve(weather,bearing)
  const {smart,fixed:open,checked,eligible}=solution.compare(100)
  assert.equal(checked,1123)
  assert.ok(eligible>0&&eligible<=checked)
  assert.ok(smart.comfort<=open.comfort+1e-8&&Math.abs(smart.end-open.end)<=.05)
  assert.ok(smart.wh.total<=open.wh.total+1e-6)
  assert.throws(()=>solution.compare(80))
  for(const shade of [100,45,12]){
   const {smart:other,fixed,hourly}=solution.compare(shade)
   assert.equal(hourly.rows.length,24)
   for(const key of ['lights','hvac','total']){
    const value=w=>key==='hvac'?w.heat+w.cool:w[key]
    const delta=value(smart.wh)-value(fixed.wh)
    assert.ok(Math.abs(hourly.rows.reduce((sum,row)=>sum+row[key],0)-delta)<1e-6)
    for(const row of hourly.rows){
     const start=row.hour*60
     const wh=run=>run.frames.slice(start,start+60).reduce((sum,f)=>sum+value(f.power)/60,0)
     assert.ok(Math.abs(row[key]-(wh(smart)-wh(fixed)))<1e-6)
    }
   }
   assert.equal(other,smart)
   assert.equal(smart.frames.length,1440)
   if(fixed.comfort<=open.comfort+1e-8&&Math.abs(fixed.end-open.end)<=.05)assert.ok(smart.wh.total<=fixed.wh.total+1e-6)
   for(const run of [smart,fixed]){
    const sum=run.frames.reduce((w,f)=>w+f.power.lights+f.power.heat+f.power.cool,0)
    assert.ok(Math.abs(sum/60-run.wh.total)<1e-6)
    for(const f of run.frames){
     assert.equal(f.blind,run.plan[Math.floor(f.t/60)]/100)
     assert.equal(f.sky.temp,open.frames[f.t].sky.temp)
     assert.equal(f.count,open.frames[f.t].count)
     assert.equal(f.ach,open.frames[f.t].ach)
     if(!f.count)assert.equal(f.power.lights,0)
    }
   }
  }
  if(bearing==='ifc'&&!weather){
   assert.deepEqual(Array.from(smart.changes),[10,11,18])
   assert.equal(smart.wh.total.toFixed(2),'2097.20')
   assert.equal(open.wh.total.toFixed(2),'3716.25')
   assert.equal(smart.frames[0].sky.temp,14)
   assert.equal(smart.frames[8*60].sky.temp,14.8)
  }
  if(weather)assert.ok(smart.plan.every(v=>v===100))
 }
})

test('net extrema ignore zero, retain offsets, and choose the first tied hour',()=>{
 const run=(lights=0,cool=0)=>({frames:Array.from({length:1440},()=>({power:{lights,heat:0,cool}}))})
 const base=run()
 const same=m.hourly(run(10),run(0,10))
 assert.equal(same.saving,null)
 assert.equal(same.rise,null)
 assert.ok(same.rows[0].lights>0&&same.rows[0].hvac<0)
 const more=m.hourly(run(12),base)
 assert.equal(more.saving,null)
 assert.equal(more.rise.hour,0)
 assert.equal(m.hourly(run(.001),base).rise,null)
 const last=run()
 last.frames[1439].power.heat=60
 const less=m.hourly(base,last)
 assert.equal(less.rise,null)
 assert.equal(less.saving.hour,23)
 assert.equal(less.saving.total,-1)
})

test('offsets rank simultaneous lighting savings by HVAC increase, independently of net sign',()=>{
 const run=(lights,heat,cool)=>({frames:Array.from({length:1440},()=>({power:{lights,heat,cool}}))})
 const base=run(10,0,0)
 assert.equal(m.hourly(base,base).offsets.length,0)
 assert.equal(m.hourly(run(12,1,0),base).offsets.length,0)
 assert.equal(m.hourly(run(8,0,0),base).offsets.length,0)
 for(const heat of [1,2,3]){
  const match=m.hourly(run(8,heat,0),base).offsets
  assert.equal(match.length,24)
  assert.equal(match[0].hour,0)
  assert.ok(Math.abs(match[0].total-(heat-2))<1e-8)
 }
 const sample=m.solve(0,180).compare(12).hourly.offsets
 assert.deepEqual(Array.from(sample,r=>r.hour),[17,16])
 assert.equal(sample[0].total.toFixed(1),'199.3')
})

test('R52 alternatives compare the same hour and occupied samples without mutating the baseline',()=>{
 const solver=m.solve(0,180),original=solver.compare(12)
 const [auto,open,half,closed]=m.alternatives(solver,17)
 assert.equal(auto.coverage.samples,2275)
 for(const row of [auto,open,half,closed]){
  assert.equal(row.coverage.met,2275)
  assert.ok(Math.abs(row.total-row.lights-row.hvac)<1e-6)
 }
 assert.equal((half.total-auto.total).toFixed(1),'460.8')
 assert.equal((half.hourWh-auto.hourWh).toFixed(1),'-98.4')
 assert.equal((closed.hourWh-auto.hourWh).toFixed(1),'-199.3')
 assert.ok(half.outside&&closed.outside&&!auto.outside)
 assert.ok(open.coverage.credit>closed.coverage.credit)
 assert.equal(solver.compare(12).fixed,original.fixed)
 assert.equal(m.alternatives(solver,23)[0].hourWh,original.smart.frames.slice(1380).reduce((a,f)=>a+f.power.total/60,0))
})
test('occupied lighting coverage rejects incomplete evidence and counts misses',()=>{
 const frames=Array.from({length:1440},(_,t)=>({t,count:0}))
 assert.equal(m.coverage(frames),null)
 frames[10].count=1
 assert.equal(m.coverage(frames),null)
 frames[10].points=Array.from({length:7},()=>({incident:.4,output:45}))
 frames[10].points[0].output=44
 assert.equal(m.coverage(frames).met,6)
 frames[10].points[0].incident=NaN
 assert.equal(m.coverage(frames),null)
 assert.equal(m.coverage(frames.slice(1)),null)
})

test('day links select time and fixture independently of opening comparison',()=>{
 for(const [query,h,l,open] of [
  ['hour=17&lamp=4',17,4,false],['hour=00&lamp=7&compare=1',0,7,true],
  ['hour=23&lamp=8',23,null,false],['hour=24&lamp=1',null,1,false],
  ['hour=1.5&lamp=0&compare=0',null,null,false],['',null,null,false],
  ['compare=1',null,null,true]
 ]){
  const entry=m.entry(new URLSearchParams(query))
  assert.deepEqual([entry.hour,entry.lamp,entry.compare],[h,l,open])
 }
 const rows=m.alternatives(m.solve(0,180),17)
 assert.deepEqual(Array.from(rows,r=>(r.total/1000).toFixed(3)),['2.442','4.134','2.903','2.439'])
})

test('reverse lighting trade-off, no opposition and flat day use separate destinations',()=>{
 const july=m.solve(0,'ifc').compare(100).hourly
 const top=july.offsets[0]
 assert.equal(top.hour,17)
 assert.equal(top.reversed,true)
 assert.equal(top.lights.toFixed(1),'24.5')
 assert.equal(top.cool.toFixed(1),'-293.7')
 assert.equal(top.total.toFixed(1),'-269.2')
 const winter=m.solve(2,'ifc')
 const same= winter.compare(100).hourly
 assert.equal(same.offsets.length,0)
 assert.equal(same.largest,null)
 const parallel=winter.compare(12).hourly
 assert.equal(parallel.offsets.length,0)
 assert.equal(parallel.largest.hour,14)
 assert.equal(parallel.largest.total.toFixed(1),'-67.0')
})
