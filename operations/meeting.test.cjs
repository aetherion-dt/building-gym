const {test}=require('node:test'),assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm')
const src=['geometry.js','model.js','season-data.js','meeting/simulation.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n')
const meeting=vm.runInNewContext(src+'\n;meetingTrial')
test('R52 public room and dated station inputs',()=>{
 assert.equal(meeting.room.fixtures,7)
 assert.equal(meeting.room.area,55.33)
 const r=meeting.run()
 assert.equal(r.date,'2025-07-01')
 assert.equal(r.smart.frames[15].sky.temp,19.8)
 assert.equal(r.smart.frames[15].sky.cover,0)
 assert.equal(meeting.run({weather:1}).smart.frames[15].sky.cover,100)
 assert.throws(()=>meeting.run({},[]))
 for(const bad of [{story:'?'},{count:9},{delay:0},{weather:-1},{mode:'?'}])assert.throws(()=>meeting.run(bad))
})
test('confirmed vacancy, late return, no-show and missing count',()=>{
 const a=meeting.run().smart
 assert.equal(a.frames[64].count,1)
 assert.equal(a.frames[65].count,0)
 assert.equal(a.released,70)
 assert.equal(a.frames[70].power.lights,0)
 assert.equal(meeting.run({extend:true}).smart.frames[75].count,5)
 assert.equal(meeting.run({story:'absent'}).smart.released,25)
 const b=meeting.run({story:'lost'}).smart
 assert.equal(b.missing,24)
 assert.equal(b.released,null)
 for(let i=54;i<78;i++){
  const v=b.frames[i]
  assert.equal(v.count,null)
  assert.equal(v.power.lights,210)
  assert.equal(v.standby,false)
 }
 assert.equal(b.frames[82].standby,false)
 assert.equal(b.frames[83].standby,true)
})
test('consistent energy ledger, occupancy and ventilation across scenario combinations',()=>{
 for(const story of ['regular','lost','absent'])for(const weather of [0,1,2])
 for(const mode of ['work','present','bright'])for(const count of [4,6,8])
 for(const delay of [3,5,10])for(const extend of [true,false]){
  const {smart,fixed,savings,maxShift}=meeting.run({story,weather,mode,count,delay,extend})
  assert.equal(smart.frames.length,111)
  assert.ok(story==='absent'?maxShift===null:Number.isFinite(maxShift))
  for(const [i,v] of smart.frames.entries()){
   const b=fixed.frames[i]
   assert.equal(v.count,b.count);assert.equal(v.ach,b.ach);assert.equal(v.air,b.air)
   assert(v.points.every(q=>q.output>=0&&q.output<=100))
   if(v.count>0||v.count===null)assert(!v.standby)
   assert.equal(v.points.reduce((n,x)=>n+x.watts,0),v.power.lights)
  }
  for(const r of [smart,fixed]){
   const wh=r.frames.slice(0,-1).reduce((n,f)=>n+f.power.total/60,0)
   assert(Math.abs(wh-r.wh.total)<1e-8)
   assert.equal(r.frames.at(-1).energy,r.wh.total)
  }
  assert.equal(savings,fixed.wh.total-smart.wh.total)
 }
})

test('date comparison changes only weather and leaves the selected trial intact',()=>{
 for(const story of ['regular','lost','absent']){
  const base=meeting.run({story,count:4,delay:10,weather:1,extend:true,mode:'present'})
  const snapshot=JSON.stringify(base)
  const trials=meeting.compareDays(base)
  assert.equal(trials.length,3)
  assert.equal(trials[1],base)
  for(const [i,trial] of trials.entries()){
   assert.equal(trial.date,meeting.days[i])
   assert.deepEqual({...trial.settings},{...base.settings,weather:i})
   assert.deepEqual(trial.smart.frames.map(f=>f.count),base.smart.frames.map(f=>f.count))
   assert.equal(trial.savings,meeting.run({...base.settings,weather:i}).savings)
  }
  assert.equal(JSON.stringify(base),snapshot)
 }
 const days=meeting.compareDays(meeting.run())
 assert.deepEqual(Array.from(days,d=>Math.round(d.savings*10)),[1623,964,1960])
})
