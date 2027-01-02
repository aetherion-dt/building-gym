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

const {date,points}=require('./metered-day')
assert.equal(date,'2021-12-14')
assert.equal(points.length,288)
assert.equal(points.filter(r=>r[1]===null).length,7)
assert.equal(points.filter(r=>r[3]===null).length,7)
for(const [i,[energy,lux,count,shift]] of points.entries()){
 assert.ok(Number.isFinite(energy)&&energy>=0&&Number.isInteger(count)&&count>=0)
 for(const v of [lux,shift])assert.ok(v===null||Number.isFinite(v)&&v>=0)
 if(i>=96)assert.equal(shift,points[i-96][1])
}
assert.equal(points.findIndex(r=>r[2]>0),132)
assert.equal(points.findIndex(r=>r[1]===null),58)
assert.equal(points.findIndex(r=>r[3]===null),154)
assert.equal(points[205][2],4)
assert.deepEqual(points[206],[.00837,0,0,451.4714355])
assert.ok(points.slice(206,218).every(r=>r[2]===0&&r[0]>0))
assert.ok(Math.abs(points.slice(206,218).reduce((s,r)=>s+r[0]*1000,0)-101.144285)<1e-9)
assert.ok(Math.abs(points.reduce((s,r)=>s+r[0],0)-2.637415693)<1e-9)
const runs=require('./metered-runs')
const day=runs(points)
assert.deepEqual(day.map(r=>[r.start,r.end,r.minutes,r.wh.toFixed(2),r.watts.toFixed(1)]),
 [[0,132,660,'600.59','54.6'],[206,288,410,'416.43','60.9']])
const valid=[.001,null,0]
assert.deepEqual(runs([valid,[.001,4,null],valid,[null,4,0],[0,4,0],valid,valid]).map(r=>[r.start,r.end]),[[0,1],[2,3],[5,7]])
