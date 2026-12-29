'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const campus=require('./fleet.js'),Estate=require('./estate-model.js')
test('all 20,000 lights reconcile with their zone and floor at each hour',()=>{
 const day=Estate.history({},campus,new Set())
 for(const h of day){
  assert.equal(h.floors.size,100)
  assert.equal(h.index.size,1800)
  let total=0,faults=0
  for(const f of h.floors.values()){
   assert.equal(f.rows.length,18)
   const cells=new Set()
   let count=0,power=0
   for(const r of f.rows){
    const {x,y,lamps}=Estate.floorLayout(r)
    let watts=0
    for(const p of lamps){
     assert(Math.abs(x-p.x)<4&&Math.abs(y-p.y)<4)
     cells.add([p.x,p.y].join('/'))
     if(p.failed)faults++
     assert.equal(p.value,r.failed.includes(p.index)?60:r.level)
     watts+=p.watts;count++
    }
    assert(Math.abs(watts-r.after)<1e-6)
    power+=watts
   }
   assert.equal(count,200);assert.equal(cells.size,200)
   assert(Math.abs(f.power-power)<1e-6)
   total+=power
  }
  assert.equal(faults,h.faults)
  assert(Math.abs(total-h.next*1000)<1e-6)
 }
})
test('repairing a selected zone leaves other zones alone and agrees with both daily ledgers',()=>{
 const settings={cloud:true,policy:'smart'}
 const a=Estate.history(settings,campus,new Set()),ids=['B-02-09','A-01-18',a[0].rows.find(r=>r.people===null).id]
 const b=Estate.history(settings,campus,new Set(ids))
 const sum=day=>day.reduce((s,h)=>s+h.next,0)
 assert(Math.abs(sum(b)-sum(a)-ids.reduce((s,id)=>s+campus.compareRepair(id,settings).kWh,0))<1e-6)
 for(const h of b)for(const r of h.rows){
  if(!ids.includes(r.id))assert.deepEqual(r,a[h.hour].index.get(r.id))
  else {assert.notEqual(r.people,null);assert.equal(r.failed.length,0)}
 }
})
test('changing buildings keeps floor and room in bounds',()=>{
 assert.equal(Estate.shift('A',48,4),'A-20-04')
 assert.equal(Estate.shift('B',0,21),'B-01-18')
 assert.equal(Estate.shift('C',48,1),'C-48-01')
 assert.throws(()=>Estate.shift('D',1,1))
})
