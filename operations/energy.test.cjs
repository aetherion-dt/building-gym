'use strict'
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const src=['geometry.js','model.js','energy.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
const {day,defaults,energyLedger,hourlyDifferences,differenceSource,clock}=vm.runInNewContext(src+'\n;({day,defaults,energyLedger,hourlyDifferences,differenceSource,clock})')
const value=(lights=0,heat=0,cool=0)=>({lights,heat,cool,total:lights+heat+cool})
const pairs=Array.from({length:11},()=>({active:value(),reference:value()}))
assert.equal(hourlyDifferences(pairs).extreme('total',1).length,0)
pairs[0]={active:value(0,2),reference:value(2)}
pairs[1]={active:value(0,2),reference:value()}
pairs[10]=pairs[1]
const {rows,extreme}=hourlyDifferences(pairs)
assert.equal(rows[0].delta.total,0)
assert.equal(rows[0].up,2)
assert.equal(rows[0].down,2)
assert.deepEqual([...extreme('total',1)].map(r=>r.i),[1,10])
assert.equal(extreme('total',-1).length,0)
assert.equal(extreme('lights',-1)[0].i,0)
assert.equal(clock(0),'08:00')
assert.equal(clock(659),'18:59')
assert.equal(clock(660),'19:00')
assert.throws(()=>hourlyDifferences(pairs.slice(1)))
assert.throws(()=>hourlyDifferences([...pairs.slice(1),{reference:value(),active:value(null)}]))
for(const full of [false,true]){
 const run=day(defaults())
 const report=energyLedger(run,full?'full':'schedule')
 const {rows,extreme}=hourlyDifferences(report.hours)
 for(const k of ['total','lights','heat','cool']){
  assert.ok(Math.abs(rows.reduce((s,r)=>s+r.delta[k],0)-(report.daily.active[k]-report.daily.reference[k]))<1e-8)
  for(const r of rows){
   const hit=differenceSource(run.history,r,k,full,3,3.5)
   if(!r.delta[k]){assert.equal(hit,null);continue}
   assert.equal(Math.floor(hit.minute/60),r.i)
   assert.equal(Math.sign(hit.now-hit.base),Math.sign(r.delta[k]))
   assert.equal(hit.missing,r.i===6?38:0)
  }
 }
 const r=extreme('total',-1)[0]
 console.log(full?'full':'schedule',clock(r.i*60),r.delta,differenceSource(run.history,r,'total',full,3,3.5))
 if(!full){assert.equal(r.i,8);assert.equal(r.delta.total.toFixed(3),'-2.664')}
}

const workday=day(defaults())
const profile=hourlyDifferences(energyLedger(workday).hours)
const biggestHeat=profile.extreme('heat',1)[0]
assert.equal(biggestHeat.i,2)
assert.equal(biggestHeat.delta.heat.toFixed(3),'0.294')
assert.equal(biggestHeat.delta.total.toFixed(3),'-1.715')
const hit=differenceSource(workday.history,biggestHeat,'heat',false,3,3.5)
assert.equal(hit.minute,120)
assert.equal(hit.id,109)
assert.equal(hit.component,'heat')
assert.equal(hit.now.toFixed(1),'99.8')
assert.equal(hit.base.toFixed(1),'48.1')
const same=day({...defaults(),smart:false})
const noDiff=hourlyDifferences(energyLedger(same,'full').hours)
assert(noDiff.rows.every(r=>!r.up&&!r.down&&!r.delta.total))
