const assert=require('node:assert/strict')
const rooms=require('./metered-data')
assert.equal(rooms.length,5)
for(const [a,b] of rooms){
 assert.equal(a.n,a.days*288)
 assert.equal(a.total,b.total)
 for(const r of [a,b]){
  assert.equal(r.profile.length,96)
  assert.equal(r.profile.reduce((n,p)=>n+p[0],0),r.n-r.missing)
  let prev=r.total
  for(const [delay,[kwh,n,lux]] of Object.entries(r.waits)){
   assert(kwh<=prev&&kwh>=0&&n>0&&lux>=0)
   assert.equal(kwh,a.waits[delay][0])
   prev=kwh
  }
  for(const p of r.profile)assert(p[0]>0&&p.every(v=>Number.isFinite(v)&&v>=0))
 }
}
assert.equal(rooms.reduce((n,[a])=>n+a.n,0),52128)
assert.equal(rooms.reduce((n,[a])=>n+a.n-a.missing,0),47435)
assert.equal(rooms.reduce((n,[,b])=>n+b.missing,0),85)
