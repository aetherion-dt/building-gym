const {test}=require('node:test')
const assert=require('node:assert/strict')
const {daylightLedger,daylightOrder}=require('./daylight-study.js')
const rooms=[{id:5,f:1},{id:4,f:1},{id:8,f:2}]
test('Rank energy and percentage on distinct denominators',()=>{
 const hours=[8,9,10]
 const rows=daylightLedger(rooms,hours,r=>r.id===8?4:10,(r,h)=>h===8?0:r.id===8?2:10)
 assert.deepEqual(rows.map(r=>r.saved),[10,10,8])
 assert.deepEqual(daylightOrder(rows,-1,'rate').map(r=>r.room.id),[8,4,5])
 assert.deepEqual(daylightOrder(rows,-1,'saved').map(r=>r.room.id),[4,5,8])
 assert.equal(daylightOrder(rows,1,'saved').length,2)
 assert.deepEqual(rows[2].readings.map(r=>r.saved),[4,2,2])
})
test('Zero baseline has no percentage, no change remains a zero',()=>{
 const rows=daylightLedger(rooms,[3],r=>r.id===4?1:0,r=>r.id===4?1:0)
 assert.equal(daylightOrder(rows,-1,'saved').length,3)
 assert.equal(daylightOrder(rows,-1,'rate').length,1)
 assert.equal(rows[1].rate,0)
})
test('Reject incomplete records instead of treating them as savings',()=>{
 for (const invalid of [NaN,null,Infinity,undefined,-1]){
  const data=daylightLedger(rooms,[1,2],()=>1,(room,h)=>h===1?invalid:1)
  assert.equal(daylightOrder(data,-1,'saved').length,0)
 }
 assert.equal(daylightOrder(daylightLedger(rooms,[],()=>0,()=>0),-1,'rate').length,0)
})

test('reconcile room totals and hourly electricity across a night shift',()=>{
 const {studyInputs,combinedLoad}=require('./daylight-study.js')
 const pairedLoad=require('./paired-load.js')
 const hours=Array.from({length:24},(_,i)=>{
  const h=(12+i)%24
  return {h,temp:2,on:h>=20||h<6}
 })
 const rows=studyInputs([{area:24},{area:36}],{
  hours,light:()=>[0,120],output:lux=>lux===0?83:63
 },pairedLoad)
 const totals=combinedLoad(rows)
 const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
 close(totals.lights.base,2*2*24.9*10/1000)
 close(totals.lights.saved,2*6*10/1000)
 assert.ok(totals.heat.saved<0)
 close(combinedLoad(rows,14).total.base,0)
 close(combinedLoad(rows,0).lights.saved,.012)
 for(const k of Object.keys(totals)){
  for(const field of ['base','active','saved']){
   close(totals[k][field],hours.reduce((sum,t)=>sum+combinedLoad(rows,t.h)[k][field],0))
  }
 }
 close(totals.total.saved,totals.lights.saved+totals.heat.saved+totals.cool.saved)
})
test('The highest hourly average follows the concurrent load and can move after dimming',()=>{
 const {coincidentPeaks,combinedLoad}=require('./daylight-study.js')
 const room=power=>({ledger:{hours:Array.from({length:24},(_,h)=>{
  const [base,active]=power[h]||[0,0]
  return {h,base:{lights:base,heat:0,cool:0,total:base},active:{lights:active,heat:0,cool:0,total:active}}
 })}})
 const rooms=[room({8:[5,1],9:[1,1]}),room({8:[0,0],9:[3,2]})]
 const day=Array.from({length:24},(_,h)=>({h,...combinedLoad(rooms,h).total}))
 assert.deepEqual(coincidentPeaks(day),{base:{h:8,kw:5},active:{h:9,kw:3},saved:2})
 assert.throws(()=>coincidentPeaks(day.slice(0,23)))
 assert.throws(()=>coincidentPeaks([day[1],...day.slice(1)]))
 assert.throws(()=>coincidentPeaks([{h:0,base:1,active:NaN},...day.slice(1)]))
 const tie=Array.from({length:24},(_,i)=>({h:(i+18)%24,base:0,active:1}))
 assert.deepEqual(coincidentPeaks(tie),{base:{h:18,kw:0},active:{h:18,kw:1},saved:-1})
})
test('Extremes follow the hour while a selected fixture stays pinned',()=>{
 const {daylightProbe}=require('./daylight-study.js')
 const a=[12,0,835,835],b=[190,1010,20,0]
 assert.equal(daylightProbe(a,'min'),1)
 assert.equal(daylightProbe(a,'max'),2)
 assert.equal(daylightProbe(b,'max'),1)
 assert.equal(daylightProbe(b,2),2)
 assert.equal(daylightProbe(b,0),0)
 assert.equal(daylightProbe([0],'min'),0)
 assert.equal(daylightProbe([0,0],'max'),0)
})

test('hourly offsets include partial and reversed savings and exclude unrelated changes',()=>{
 const {offsetHours}=require('./daylight-study')
 const samples=[[1,0],[1,2],[3,1],[0,4],[-1,5],[2,-1],[2,.04],[2,2]]
   .map(([lightWh,hvacWh],h)=>({h,lightWh,hvacWh}))
 assert.deepEqual(offsetHours(samples).map(r=>r.h),[1,7,2])
 assert.equal(offsetHours([]).length,0)
 assert.equal(samples[0].h,0)
})

test('opposing changes prioritize net reversals and fall back to absolute hourly change',()=>{
 const {offsetHours,largestChange}=require('./daylight-study')
 const rows=[[20,15],[-1,-2],[3,5],[-2,4],[0,0]]
  .map(([lightWh,hvacWh],h)=>({h,lightWh,hvacWh,saved:(lightWh-hvacWh)/1000}))
 assert.deepEqual(offsetHours(rows).map(r=>r.h),[2,1,0])
 assert.equal(largestChange(rows).h,3)
 assert.equal(largestChange([{saved:0},{saved:.000049}]),null)
})
