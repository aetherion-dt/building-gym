const assert=require('node:assert/strict')
const campus=require('./fleet')
const r=campus()
assert.deepEqual(r,campus())
assert.equal(r.rows.length,1800)
assert.equal(r.total,20000)
assert.equal(r.faults,88)
assert.equal(r.unknown,63)
assert.equal(r.next,238.1931)
assert.equal(new Set(r.rows.map(x=>x.id)).size,1800)
assert.equal(campus({kind:'meeting'}).rows.length,600)
assert(campus({cloud:true}).next>r.next)
assert(campus({policy:'presence'}).next>r.next)
assert.equal(campus({missing:false}).unknown,0)
assert.throws(()=>campus({hour:24}))
for(const [building,n] of Object.entries({A:20,B:32,C:48})){
 const result=campus({building})
 assert.equal(result.total,n*200)
 for(const row of result.rows){
  if(row.people===null)assert.equal(row.level,100)
  if(row.people===0)assert.equal(row.level,0)
  assert(Math.abs(row.after-((row.count-row.failed.length)*row.level+60*row.failed.length)*.3)<1e-8)
 }
}
const times=Array.from({length:100},(_,i)=>{
 const start=performance.now()
 const x=campus({hour:i%24})
 assert.equal(x.total,20000)
 return performance.now()-start
}).sort((a,b)=>a-b)
console.log('100 runs ms',times[49],times[94])
