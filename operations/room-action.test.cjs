const {test}=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const src=['geometry.js','model.js','room-action.js'].map(file=>fs.readFileSync(path.join(__dirname,file),'utf8')).join('\n')
const {defaults,evaluateStandby}=vm.runInNewContext(src+'\n;({defaults,evaluateStandby})')
const both={delay:5,lights:true,hvac:true}
const result=evaluateStandby(defaults(),both)
test('24 rooms, 660 intervals each, no energy at the closing boundary',()=>{
 assert.equal(result.rows.length,24)
 for(const {room,series,base,next,delta,periods,active} of result.rows){
  assert.equal(series.length,660)
  assert.equal(periods.reduce((n,[a,b])=>n+b-a,0),active)
  assert.ok(Math.abs(base.total-next.total-delta.lights-delta.heat-delta.cool)<1e-7)
  assert.ok(Math.abs(series[659].deltaWh-delta.total)<1e-7)
  assert.ok(Math.abs(next.total-series.reduce((n,s)=>n+s.right.total/60,0))<1e-7)
  for(const [t,s] of result.after.history.get(room.id).entries()){
   const a=result.before.history.get(room.id)[t]
   assert.equal(s.people,a.people);assert.equal(s.co2,a.co2);assert.equal(s.reserved,a.reserved)
   if(s.people!==0){assert.equal(s.standby,false);assert.equal(s.watts,a.watts)}
  }
 }
})
test('Unknown people break the delay, and returning occupants restore the room',()=>{
 const r=result.after.history.get(52)
 assert.equal(r[4].standby,false);assert.equal(r[5].standby,true)
 assert.equal(r[63].standby,false)
 assert.equal(r[369].standby,false);assert.equal(r[369].output,100)
 assert.equal(result.rows.find(x=>x.room.id===52).missing,38)
})
test('Lighting-only savings include any heating rebound and exclude air handling',()=>{
 const pair=evaluateStandby(defaults(),{...both,hvac:false})
 assert.ok(pair.rows.some(x=>x.delta.heat<0))
 for(const x of pair.rows)assert.ok(x.delta.lights>=0)
 const noHVAC=evaluateStandby({...defaults(),conditioning:false},both)
 for(const x of noHVAC.rows)assert.ok(Math.abs(x.delta.total-x.delta.lights)<1e-7)
})
test('No changes, single control, and invalid settings',()=>{
 for(const r of evaluateStandby(defaults(),{...both,lights:false,hvac:false}).rows)assert.equal(r.delta.total,0)
 for(const r of evaluateStandby(defaults(),{...both,lights:false}).rows)assert.equal(r.delta.lights,0)
 assert.throws(()=>evaluateStandby(defaults(),{...both,delay:-1}))
 assert.throws(()=>evaluateStandby(defaults(),both,0))
})
