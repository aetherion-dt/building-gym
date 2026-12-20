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
const context={window:{},document:{getElementById:id=>elements[id]??={}}}
vm.runInNewContext(fs.readFileSync('gym.js','utf8')+'\n'+fs.readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0],context)
assert.match(elements.aware.innerHTML,/70.57/)
elements.weather.value='winter'
elements.limit.value=2
elements.chart.clientWidth=900
context.draw()
assert.match(elements.base.innerHTML,/44 h discomfort/)
assert.doesNotMatch(elements.chart.innerHTML,/NaN|Infinity/)
console.log('Simulation and display checks passed')
