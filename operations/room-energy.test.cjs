'use strict'
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const src=['geometry.js','model.js','energy.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
const {roomChanges,defaults,day,energyLedger,electric}=vm.runInNewContext(src+'\n;({roomChanges,defaults,day,energyLedger,electric})')
function near(x,y){assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)}
for(const full of [false,true])for(const weather of [null,-12,31]){
 test('Reconcile room end uses and trace the largest power gap · '+[full?'full':'bookings',weather??'synthetic'].join(' / '),()=>{
  const forecast=weather===null?null:{points:Array.from({length:12},(_,i)=>({temp:weather,cover:35,ms:Date.UTC(2025,weather<0?0:6,15,6+i)}))}
  const run=day({...defaults(),forecast})
  const report=energyLedger(run,full?'full':'schedule',2.7,4)
  const {active,reference}=report.daily
  const rows=roomChanges(report)
  assert.equal(rows.length,24)
  const sum=k=>rows.reduce((s,r)=>s+r[k],0)
  near(sum('total'),active.total-reference.total)
  near(sum('lights'),active.lights-reference.lights)
  near(sum('hvac'),active.heat+active.cool-reference.heat-reference.cool)
  assert.equal(sum('unknown'),38)
  assert.equal(rows.find(r=>r.id===52).unknown,38)
  const sorted=roomChanges(report,4,'hvac')
  const ids=new Set([0,1,2,3].flatMap(f=>roomChanges(report,f).map(r=>{assert.equal(r.f,f);return r.id})))
  assert.equal(ids.size,rows.length)
  rows.forEach((r,i)=>{
   near(r.lights+r.hvac,r.total)
   if(i){
    assert.ok(rows[i-1].total<=r.total+1e-9)
    assert.ok(sorted[i-1].hvac>=sorted[i].hvac-1e-9)
   }
   const delta=run.history.get(r.id).slice(0,660).map(s=>electric(s.watts,s.hvac,2.7,4).total-electric(full?s.allWatts:s.bookedWatts,full?s.allHVAC:s.bookedHVAC,2.7,4).total)
   near(r.peakDelta,delta[r.minute])
   near(Math.abs(r.peakDelta),Math.max(...delta.map(Math.abs)))
  })
 })
}
test('With full light in both policies the room list stays ordered with no spurious gain',()=>{
 const report=energyLedger(day({...defaults(),smart:false,fault:false}),'full')
 const rows=roomChanges(report)
 rows.forEach((r,i)=>{
  assert.equal(r.total,0);assert.equal(r.unknown,0);assert.equal(r.peakDelta,0)
  if(i)assert.ok(rows[i-1].id<r.id)
 })
 assert.throws(()=>roomChanges(report,5))
 assert.throws(()=>roomChanges(report,2,'date'))
})
