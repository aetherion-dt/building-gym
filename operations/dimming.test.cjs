'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {request,plan,replay}=require('./dimming.cjs')
const fs=require('node:fs'),vm=require('node:vm')
const clear={motion:0,rise:2}
test('a missing interval, current motion, rising CO₂ or a new day resets the timer',()=>{
 for(const signal of [null,{}, {...clear,motion:1},{...clear,rise:25}]){
  const s=new Map()
  const apply=(m,reading,date='2023-10-01')=>request(s,'A',date,m,reading,5,true)
  assert.equal(apply(480,clear),false)
  assert.equal(apply(485,clear),true)
  assert.equal(apply(490,signal),false)
  assert.equal(apply(495,clear),false)
  assert.equal(apply(505,clear),false)
  assert.equal(apply(510,clear,'2023-10-02'),false)
 }
})
test('unknown occupancy is unscored and does not reset the sensor controller',()=>{
 const rows=[null,0,1].map((reference,i)=>({room:'B',date:'d',minute:5*i,signal:clear,reference,lamp:0}))
 const a=replay(rows,5,true,false)
 assert.equal(a.unscored,1)
 assert.equal(a.vacant,1)
 assert.equal(a.misses,1)
 assert.equal(replay(rows,5,true,true).on,0)
 assert.equal(plan(rows,false),null)
})
test('only previously supported rooms qualify. No incremental opportunity on observed switch-on bins',()=>{
 const d=vm.runInNewContext(fs.readFileSync(__dirname+'/dimming-data.js','utf8')+'\nlightingTrials')
 const picked=[...'ABCDEF'].filter(k=>d.scheduled[k].delay)
 assert.equal(picked.join(''),'BE')
 assert.equal(picked.reduce((n,k)=>n+d.scheduled[k][d.scheduled[k].delay][1].vacant,0),1054)
 for(const k of 'ABCDEF')assert.equal(d.observed[k].delay,null)
 assert.equal(d.scheduled.Aalborg[15][1].misses,51)
 assert.equal(d.observed.Aalborg[5][1].on,9733)
})
