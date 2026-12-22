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
