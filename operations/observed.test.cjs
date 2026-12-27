'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const {review}=require('./observed-lights.cjs')
const rows=()=>Array.from({length:5},(_,i)=>({room:'A',date:'2023-11-01',minute:480+i*5,label:0,scores:{lamp:1,active:Number(i<4)}}))
test('inspect only complete bins after the delay and count lingering motion separately',()=>{
 const a=review(rows(),15).A
 assert.deepEqual(a,{samples:5,missing:0,on:5,occupied:0,quiet:5,after:2,active:1})
 assert.throws(()=>review(rows(),2))
})
test('a gap, switch-off, occupant, unknown or day boundary resets the streak',()=>{
 for(const patch of [{label:null},{label:1},{date:'2023-11-02'},{minute:492},{scores:{lamp:0}},{scores:{lamp:null}},{scores:{lamp:1,active:null}}]){
  const r=rows();Object.assign(r[2],patch)
  assert.equal(review(r,15).A.after,0)
 }
 const other=rows().map(r=>({...r,room:'B'}))
 assert.equal(review([...rows(),...other],15).B.after,2)
})
test('ledger covers the same evaluation intervals as the room study',()=>{
 const data=vm.runInNewContext(fs.readFileSync(__dirname+'/observed-data.js','utf8')+'\nobservedLights')
 const n=k=>Object.values(data[15]).reduce((s,r)=>s+r[k],0)
 assert.equal(n('samples')-n('missing'),21014)
 assert.equal(n('after'),305);assert.equal(n('active'),292)
 for(const k of Object.keys(data[5]))assert.ok(data[5][k].after>=data[30][k].after)
})
