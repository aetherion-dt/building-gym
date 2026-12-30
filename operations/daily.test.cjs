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
