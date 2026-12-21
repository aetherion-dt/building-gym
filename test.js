const assert=require('node:assert/strict')
const evaluate=require('./gym')
const fs=require('node:fs'),vm=require('node:vm')
const summer=evaluate()
assert.deepEqual(summer,evaluate())
assert.notDeepEqual(summer.inputs,evaluate(43).inputs)
assert.equal(summer.baseline.kWh.toFixed(2),'106.27')
assert.equal(summer.occupancy.kWh.toFixed(2),'70.57')
assert.equal(summer.occupancy.discomfort,6)
assert.equal(summer.baseline.discomfort,0)
assert.throws(()=>evaluate(-1))
assert.throws(()=>evaluate(42,'winter',-1))
assert.deepEqual(evaluate(0,'summer',0).baseline,evaluate(0,'summer',0).occupancy)
for(const run of [summer,evaluate(42,'winter',2),evaluate(8,'winter',6,365)]){
  assert.equal(run.inputs.length,24*run.days)
  for(const r of [run.baseline,run.occupancy]){
    let energy=0,hours=0
    r.trace.forEach(({heat,temp},i)=>{
      assert(Math.abs(heat)<=run.capacity)
      energy+=Math.abs(heat)
      if(run.inputs[i].occupied && Math.abs(temp-22)>2) hours++
    })
    assert(Math.abs(energy/3-r.kWh)<1e-7)
    assert.equal(hours,r.discomfort)
    if(run.capacity===2)assert.equal(hours,44)
  }
}
// Exercise UI logic at two chart widths with a minimal DOM.
const elements={seed:{value:42,checkValidity:()=>true},limit:{value:6,checkValidity:()=>true},weather:{value:'summer'},chart:{clientWidth:280,setAttribute(k,v){this[k]=v}}}
elements.sensor={value:'online'}
elements.temperature={value:'online'}
const buttons=['0','1','2'].map(test=>({
  dataset:{test},setAttribute(key,value){this[key]=String(value)}
}))
const context={window:{},document:{
  getElementById:id=>elements[id]??={},
  querySelectorAll(selector){
    assert.equal(selector,'#trials button')
    return buttons
  }
}}
vm.runInNewContext(fs.readFileSync('gym.js','utf8')+'\n'+fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0],context)
assert.match(elements.aware.innerHTML,/70.57/)
const pressed=()=>buttons.map(button=>button['aria-pressed'])
assert.deepEqual(pressed(),['true','false','false'])
elements.chart.clientWidth=900
elements.trials.onclick({target:buttons[1]})
assert.deepEqual(pressed(),['false','true','false'])
assert.match(elements.base.innerHTML,/44 h discomfort/)
assert.doesNotMatch(elements.chart.innerHTML,/NaN|Infinity/)
elements.trials.onclick({target:buttons[2]})
assert.deepEqual(pressed(),['false','false','true'])
assert.match(elements.status.textContent,/Presence missing 168 h/)
elements.trials.onclick({target:buttons[0]})
assert.deepEqual(pressed(),['true','false','false'])
assert.match(elements.aware.innerHTML,/70.57/)
console.log('Simulation and display checks passed')

assert.throws(()=>evaluate(42,'summer',6,7,'unknown'))
for(const season of ['summer','winter']){
  const normal=evaluate(42,season)
  const loss=evaluate(42,season,6,7,'morning')
  const offline=evaluate(42,season,6,7,'offline')
  assert.equal(loss.missingHours,42)
  assert.equal(offline.missingHours,168)
  assert.deepEqual(offline.occupancy,normal.baseline)
  assert.deepEqual(loss.baseline,normal.baseline)
  loss.inputs.forEach(({outdoor,occupied,reading},i)=>{
    assert.deepEqual(normal.inputs[i],{outdoor,occupied,reading:occupied,tempMissing:false})
    assert.equal(reading,i%24>=5 && i%24<11?null:occupied)
  })
  assert.equal(loss.occupancy.kWh.toFixed(2),season==='summer'?'81.19':'169.01')
  assert.equal(loss.occupancy.discomfort,season==='summer'?0:1)
}
console.log('Presence loss checks passed')

assert.throws(()=>evaluate(42,'summer',6,7,'online','invalid'))
for(const season of ['summer','winter']){
  const scenario=(p,t)=>evaluate(42,season,6,7,p,t)
  const reference=scenario('online','online')
  const loss=scenario('online','morning')
  const both=scenario('morning','morning')
  const extended=scenario('offline','morning')
  const outage=scenario('offline','offline')
  assert.equal(loss.tempMissingHours,42)
  assert.deepEqual(extended.occupancy,loss.baseline)
  for(const policy of ['baseline','occupancy']){
    const r=loss[policy]
    assert.deepEqual(both[policy],r)
    assert.equal(outage[policy].kWh,0)
    assert.equal(outage[policy].discomfort,44)
    assert(outage[policy].trace.every(i=>i.observed===null))
    let previous=22
    r.trace.forEach(({observed,heat,temp},i)=>{
      const {outdoor,occupied}=reference.inputs[i]
      const passive=previous+(0.2*(outdoor-previous)+(occupied?0.8:0))/3
      const missing=i%24>=5 && i%24<11
      assert.deepEqual(loss.inputs[i],{...reference.inputs[i],tempMissing:missing})
      assert.equal(observed,missing?null:passive)
      if(missing) assert.equal(heat,0)
      assert.equal(temp,passive+heat/3)
      previous=temp
    })
    assert.equal(r.discomfort,r.trace.filter((x,i)=>loss.inputs[i].occupied && Math.abs(x.temp-22)>2).length)
    if(season==='summer'){
      assert.equal(r.trace[11].heat,-6)
      assert.equal(r.discomfort,policy==='baseline'?14:22)
      assert.equal(r.kWh.toFixed(2),policy==='baseline'?'101.93':'67.11')
    }
  }
}
console.log('Temperature outage and recovery checks passed')

// Both signals drop at 05:00. One returns at 07:00, the other at 11:00.
for(const presenceFirst of [true,false]){
  const [p,t]=presenceFirst?['early','morning']:['morning','early']
  const run=evaluate(42,'summer',6,7,p,t)
  const control=evaluate(42,'summer',6,7,'online',t)
  assert.deepEqual(run.baseline,control.baseline)
  if(presenceFirst) assert.deepEqual(run.occupancy,control.occupancy)
  const totals=[run.baseline,run.occupancy].map(r=>[r.kWh.toFixed(2),r.discomfort])
  assert.deepEqual(totals,presenceFirst?[['101.93',14],['67.11',22]]:[['105.94',0],['78.31',0]])
  run.inputs.forEach(({reading,occupied,tempMissing},i)=>{
    const h=i%24
    assert.equal(reading,h>=5 && h<(presenceFirst?7:11)?null:occupied)
    assert.equal(tempMissing,h>=5 && h<(presenceFirst?11:7))
    for(const {trace} of [run.baseline,run.occupancy]){
      assert.equal(trace[i].observed===null,tempMissing)
      if(tempMissing) assert.equal(trace[i].heat,0)
    }
  })
  const trace=run.occupancy.trace
  if(!presenceFirst){
    assert(trace[7].heat<0)
    assert.equal(trace[7].temp,23)
  }
  assert(trace[11].heat<0) // Occupied Monday
  const sunday=trace[6*24+11]
  assert(sunday.observed>23 && sunday.observed<29)
  assert.equal(sunday.heat,0) // Empty Sunday, setback restored
  console.log(p+' presence / '+t+' temperature',totals)
}
