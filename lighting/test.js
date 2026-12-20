'use strict'
const assert=require('node:assert/strict')
const {simulate}=require('./lighting')
const window={}
require('node:vm').runInNewContext(require('node:fs').readFileSync(__dirname+'/lighting.js','utf8'),{window})
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' != '+b)
const base=simulate()
assert.equal(JSON.stringify(window.Lighting.simulate()),JSON.stringify(base))
assert.deepEqual(base,simulate({floor:1,zone:0}))
assert.equal(base.baselineKwh,8748)
assert.equal(base.kwh,2978.6043)
assert.equal(simulate({mode:'schedule'}).kwh,8748)
assert.equal(simulate({mode:'clean'}).kw,576)
assert(simulate({mode:'focus'}).kwh>base.kwh)
assert(simulate({mode:'meeting'}).kwh<base.kwh)
assert(simulate({weather:'cloud'}).kwh>base.kwh)
const off=simulate({hour:2,unknown:true})
assert.equal(off.zones[0].people,null)
assert.equal(off.zones[0].level,60)
assert.equal(off.zones[1].level,0)
const manual={mode:'schedule',override:true,zone:19,level:40,floor:20}
for(const minutes of [0,1,30,60,91,120]){
  const r=simulate({...manual,minutes})
  near(r.kwh,8748-47*0.03*0.6*minutes/60)
  assert.equal(r.lights[18*40+32].level,minutes?40:100)
  assert.equal(r.lights.filter(l=>l.level===40).length,minutes?47:0)
  assert.equal(r.lights[959].level,100)
}
near(simulate({...manual,hour:23,minutes:120}).kwh,8748+47*0.03*0.4)
assert(simulate({dimmable:false,override:true}).lights.every(l=>[0,100].includes(l.level)))
const held=simulate({outage:true,override:true,level:0})
assert.equal(held.lights[0].level,simulate({hour:13}).zones[0].level)
assert.equal(held.lights[40].level,0)
assert.equal(simulate({mode:'schedule',hour:22,outage:true}).lights[0].level,100)
let total=0
for(let hour=0;hour<24;hour++) total+=simulate({hour}).kw
near(total,base.kwh)
const opts={floors:50,floor:50,outage:true,unknown:true,override:true,level:25}
const max=simulate(opts)
assert.equal(max.offline,400)
assert.equal(max.unknown,2400)
assert.equal(max.lights.length,960)
assert.equal(max.zones.length,20)
assert.equal(max.lights.filter(l=>l.excluded).length,20)
assert.equal(max.lights.filter(l=>l.offline).length,8)
for(const z of max.zones){
  let watts=0
  for(let i=0;i<960;i++){
    const l=max.lights[i]
    assert(l.level>=0 && l.level<=100)
    if(Math.floor(i/240)*5+Math.floor(i%40/8)===z.id) watts+=l.level*0.3
  }
  near(watts,z.watts)
}
assert.equal(simulate({floors:50,mode:'schedule'}).kw,1440)
for(const bad of [{floors:51},{floor:21},{zone:20},{hour:24},{level:-1},{mode:'x'}])
  assert.throws(()=>simulate(bad),RangeError)
console.log('Lighting checks passed', {baselineKwh:max.baselineKwh,kwh:max.kwh,kw:max.kw})
