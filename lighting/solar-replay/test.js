'use strict'
const assert=require('node:assert/strict')
const parseSky=require('./solar')
const {simulate}=parseSky
const near=(a,b)=>assert(Math.abs(a-b)<1e-8)
assert.equal(simulate({irradiance:0}).zones[0].watts,1158)
assert.equal(simulate({irradiance:800}).zones[0].level,10)
for(const mode of ['late','gap']){
  for(let h=0;h<24;h++){
    const r=parseSky.replay(h,mode,simulate)
    const interrupted=h>=10&&h<15
    assert.equal(r.usable,!interrupted)
    assert.equal(r.delta,interrupted?[56.4,56.4,84.6,56.4,84.6][h-10]:0)
    if(interrupted) assert.equal(r.actual.level,80)
    if(h===14) assert.equal(r.received,mode==='late'?42:null)
    if(h===15) assert.equal(r.actual.level,77)
    assert.equal(parseSky.replay(h,'normal',simulate).delta,0)
  }
}
console.log('Replay outage and recovery checks passed')

assert.equal(parseSky.recovery('normal',simulate),null)
for(const mode of ['late','gap']){
  for(const step of [1,2,3]){
    const r=parseSky.recovery(mode,simulate,step)
    assert.equal(r.levels.length,10)
    assert.deepEqual(r.levels.slice(0,3),[[79,78,77],[78,77,77],[77,77,77]][step-1])
    assert(r.levels.slice(3).every(x=>x===77))
    near(r.instantWh,185.95)
    near(r.extraWh,[0.705,0.235,0][step-1])
    near(r.gradualWh,r.levels.reduce((sum,l)=>sum+(1+47*l/100)*30/60,0))
  }
}
console.log('Recovery ramp checks passed')

for(const mode of ['late','gap']){
  const policies=[1,2,3].map(step=>parseSky.recovery(mode,simulate,step))
  assert.deepEqual(policies.map(p=>p.targetMinute),[2,1,0])
  assert.deepEqual(policies.map(p=>p.firstDrop),[1,2,3])
  assert(policies[0].extraWh>policies[1].extraWh && policies[1].extraWh>policies[2].extraWh)
}
console.log('Operator comparison checks passed')

assert.equal(parseSky.peakHours('normal',simulate),null)
for(const mode of ['late','gap']){
  assert.deepEqual(parseSky.peakHours(mode,simulate),{max:84.6,hours:[12,14]})
  assert.deepEqual(parseSky.peakHours(mode,()=>({zones:[{watts:100}]})),{max:0,hours:[]})
}
console.log('Peak power checks passed')

const record=Array(24).fill(0)
assert.equal(parseSky.checkRecord(record),'')
assert.equal(parseSky.checkRecord(record.map(()=>1600)),'')
for(const wrong of [null,record.slice(1),record.concat(0),Array(24)]){
  assert.ok(parseSky.checkRecord(wrong))
}
for(const value of [null,NaN,Infinity,-1,1601,'0',1.5]){
  const bad=record.slice()
  bad[14]=value
  assert.match(parseSky.checkRecord(bad),/14시/)
}
for(const hour of [-1,24,0.5])assert.throws(()=>parseSky.replay(hour,'normal',simulate),RangeError)
for(const mode of ['normal','gap','late']){
  const accepted=record.filter((_,h)=>parseSky.replay(h,mode,simulate).usable)
  assert.equal(accepted.length,mode==='normal'?24:19)
}
console.log('Source validation and controller coverage checks passed')

for(const mode of ['normal','late','gap']){
  assert.equal(parseSky.explainChange(0,mode),null)
  for(let h=1;h<24;h++){
    const change=parseSky.explainChange(h,mode)
    near(change.daylight+change.fault,change.total)
    if(mode==='normal')assert.equal(change.fault,0)
  }
  if(mode!=='normal'){
    assert.deepEqual(parseSky.explainChange(15,mode),{daylight:42.3,fault:-84.6,total:-42.3})
    assert.deepEqual(parseSky.explainChange(14,mode),{daylight:-28.2,fault:28.2,total:0})
  }
}
console.log('Hourly change checks passed')

for(const mode of ['gap','late']){
  const screen=w=>parseSky.screenLimit(mode,w)
  assert.deepEqual(screen(1110),{existing:19,worsened:[],crossings:[10,11,12,13,14]})
  const result=screen(1100)
  assert.equal(result.existing,22)
  assert.deepEqual(result.crossings,[12,14])
  assert.deepEqual(result.worsened.map(x=>x.hour),[10,11,13])
  for(const x of result.worsened){
    near(x.before,1.6)
    near(x.after,58)
    near(x.increase,56.4)
  }
  assert.deepEqual(screen(1101.6).crossings,[10,11,12,13,14])
  assert.deepEqual(screen(1158),{existing:0,worsened:[],crossings:[]})
  assert.equal(screen(1101.6).worsened.length,0)
  assert.equal(screen(0).existing,24)
  assert.deepEqual(screen(0).crossings,[])
  assert.equal(screen(0).worsened.length,5)
}
assert.deepEqual(parseSky.screenLimit('normal',1110),{existing:19,worsened:[],crossings:[]})
for(const bad of [-1,NaN,Infinity,null])assert.throws(()=>parseSky.screenLimit('gap',bad),RangeError)
console.log('Power threshold checks passed')

for(const mode of ['gap','late']){
  const minutes=w=>parseSky.recoveryMinutes(mode,w)
  assert.deepEqual(minutes(1110),[10,10,10])
  assert.deepEqual(minutes(1115.7),[2,1,0])
  assert.deepEqual(minutes(1120),[2,1,0])
  assert.deepEqual(minutes(1129.8),[1,0,0])
  assert.deepEqual(minutes(1143.9),[0,0,0])
  assert.throws(()=>minutes(-1),RangeError)
}
assert.equal(parseSky.recoveryMinutes('normal',1120),null)
console.log('Recovery duration checks passed')

for(const mode of ['gap','late']){
  for(const w of [1110,1115.7,1120,1129.8,1143.9]){
    const minutes=parseSky.recoveryMinutes(mode,w)
    for(let budget=0;budget<=10;budget++){
      const rate=parseSky.slowestFit(minutes,budget)
      if(rate===null)assert(minutes.every(n=>n>budget))
      else{
        assert(minutes[rate-1]<=budget)
        assert(minutes.slice(0,rate-1).every(n=>n>budget))
      }
    }
  }
}
for(const bad of [-1,0.5,11,NaN])assert.throws(()=>parseSky.slowestFit([2,1,0],bad),RangeError)
console.log('Recovery budget checks passed')

for(const mode of ['gap','late']){
  const limits=n=>parseSky.minimumLimits(mode,n)
  assert.deepEqual(limits(0),[1143.9,1129.8,1115.7])
  assert.deepEqual(limits(1),[1129.8,1115.7,1115.7])
  assert.deepEqual(limits(10),[0,0,0])
  for(let n=0;n<=10;n++){
    limits(n).forEach((w,i)=>{
      assert(parseSky.recoveryMinutes(mode,w)[i]<=n)
      if(w>0)assert(parseSky.recoveryMinutes(mode,w-0.001)[i]>n)
    })
  }
  assert.throws(()=>limits(-1),RangeError)
}
assert.equal(parseSky.minimumLimits('normal',1),null)
console.log('Minimum recovery threshold checks passed')

for(const mode of ['late','gap']){
  const cases=parseSky.sensitivity(mode,1120,1,10)
  assert.deepEqual(cases.map(c=>c.rate),[null,2,2])
  assert.deepEqual(cases[0].minutes,[10,10,10])
  assert.deepEqual(cases[1].minutes,parseSky.recoveryMinutes(mode,1120))
  assert.deepEqual(parseSky.sensitivity(mode,1110,0,10).map(c=>c.rate),[null,null,3])
  assert.equal(parseSky.sensitivity(mode,1120,1,40)[0].irradiance,0)
  assert(parseSky.sensitivity(mode,1120,1,0).every(c=>c.rate===2))
}
assert.throws(()=>parseSky.sensitivity('gap',1120,1,-1),RangeError)
console.log('Irradiance sensitivity checks passed')

const interrupted='intermittent'
const samples=Array.from({length:24},(_,h)=>parseSky.replay(h,interrupted,simulate))
assert.deepEqual(samples.map((r,h)=>!r.usable?h:null).filter(h=>h!==null),[10,11,12,13,14,16])
assert.equal(samples[15].actual.level,77)
assert.equal(samples[16].actual.level,80)
assert.equal(samples[16].received,null)
assert.equal(samples[17].usable,true)
assert.deepEqual(parseSky.peakHours(interrupted,simulate).hours,[12,14])
assert.equal(parseSky.recovery(interrupted,simulate),null)
assert.equal(parseSky.minimumLimits(interrupted,1),null)
assert.equal(parseSky.recoveryMinutes(interrupted,1120),null)
assert.equal(parseSky.sensitivity(interrupted,1120,1,10),null)
assert.throws(()=>parseSky.replay(15,'invalid',simulate),RangeError)
console.log('Interrupted recovery checks passed')

assert.deepEqual(parseSky.transitions('normal'),[])
for(const mode of ['late','gap','intermittent']){
  const events=parseSky.transitions(mode)
  assert.deepEqual(events.map(e=>e.hour),mode==='intermittent'?[10,15,16,17]:[10,15])
  assert.equal(events[0].state,mode==='late'?'late':'missing')
  assert.deepEqual(events[1],{hour:15,state:'resumed',normal:[74,77],selected:[80,77]})
}
assert.deepEqual(parseSky.transitions('intermittent')[3],
  {hour:17,state:'resumed',normal:[80,80],selected:[80,80]})
console.log('Signal transition checks passed')

assert.equal(parseSky.reviewFirst('normal'),null)
for(const mode of ['late','gap']){
  const pick=parseSky.reviewFirst(mode)
  assert.deepEqual(pick,{hour:15,repeat:false,before:1158,after:1115.7})
  assert(!parseSky.peakHours(mode,simulate).hours.includes(pick.hour))
}
assert.deepEqual(parseSky.reviewFirst('intermittent'),
  {hour:16,repeat:true,before:1115.7,after:1158})
assert.equal(parseSky.replay(16,'intermittent',simulate).delta,0)
console.log('Transition priority checks passed')

const full=parseSky.fleetDay('normal')
assert.equal(full.occupied,6650)
assert.equal(full.unknown,0)
assert.deepEqual(full.policies.map(p=>p.kwh),[14820,8221.2,7954.71,8095.71])
assert.deepEqual(full.policies.map(p=>p.short),[0,0,3760,0])
const combined=parseSky.fleetDay('gap',1000,true)
assert.equal(combined.missing,1000)
assert.equal(combined.unknown,3500)
assert.equal(combined.policies[2].short,1270)
assert.deepEqual(combined,parseSky.fleetDay('late',1000,true))
assert.equal(parseSky.fleetDay('intermittent',1000,true).unknown,4130)
for(const zones of [100,500,1000]){
  for(const mode of ['normal','late','gap','intermittent']){
    for(const lost of [false,true]){
      const r=parseSky.fleetDay(mode,zones,lost)
      near(r.policies[0].kwh,30*zones*(24+47*10)/1000)
      for(const p of r.policies){
        assert(p.short+r.unknown<=r.occupied)
        near(p.saving,100*(1-p.kwh/r.policies[0].kwh))
      }
    }
  }
}
assert.throws(()=>parseSky.fleetDay('normal',1001),RangeError)
console.log('Fleet energy, missing inputs and occupied shortfall checks passed')

const scenarios=['online','hold','local'].map(link=>parseSky.fleetDay('normal',1000,false,link).policies)
const [timer,,,zone]=scenarios[0]
assert.deepEqual(scenarios.map(p=>p[3].short),[0,100,0])
assert.deepEqual(scenarios.map(p=>p[3].litHours),[6.65,6.69,6.81])
near(scenarios[1][3].kwh,8142.522)
near(scenarios[2][3].kwh,8281.266)
assert.throws(()=>parseSky.fleetDay('normal',1000,false,'bad'),RangeError)
const estimate=(options={})=>parseSky.investment(timer,zone,
  {price:150,days:250,cost:5e8,rated:50000,used:12000,...options})
near(estimate().annual,252160875)
near(estimate().payback,5e8/252160875)
near(estimate().years,38000/(6.65*250))
assert.equal(estimate({price:0}).payback,null)
assert.equal(estimate({used:51000}).years,0)
assert.equal(estimate({cost:0}).payback,0)
for(const bad of [{days:366},{days:0},{cost:-1},{price:NaN},{rated:0}])
  assert.throws(()=>estimate(bad),RangeError)
console.log('Radio fallback, burn hours and simple payback checks passed')

const months=require('./monthly-data')
const monthly=parseSky.monthlyComparison(months)
assert.equal(months.reduce((n,r)=>n+r[1],0),17544)
assert.equal(monthly[4].before,32406.9)
assert.equal(monthly[4].after,40420.67)
assert(monthly[1].percent<0)
assert(parseSky.monthlyComparison(months,true)[1].percent>0)
assert.throws(()=>parseSky.monthlyComparison(months.slice(1)))
for(const bad of [months[1],['2016-01',743,1],['2016-01',744,null],['2016-01',744,-1]]){
  assert.throws(()=>parseSky.monthlyComparison([bad,...months.slice(1)]))
}
console.log('Monthly electricity coverage and leap year checks passed')

const review=parseSky.zoneReview('normal',1000,false,3)
assert.equal(review.eligible.length,900)
assert.equal(review.inspect.length,100)
assert.equal(review.eligible[0].id,13)
near(review.eligible[0].saving,8.6292)
assert.deepEqual(review.inspect[0].heldShort,[11,12,13,14])
assert.equal(parseSky.zoneReview('gap',1000,false,3).eligible.length,0)
for(const p of [1,2,3]){
 for(const lost of [false,true]){
  const {eligible,inspect}=parseSky.zoneReview('normal',100,lost,p)
  const rows=[...eligible,...inspect]
  assert.equal(new Set(rows.map(z=>z.id)).size,100)
  const risk=z=>z.short.length+z.heldShort.length+z.unknown.length+z.idle.length
  assert(eligible.every((z,i)=>!risk(z)&&(!i||eligible[i-1].saving>=z.saving)))
  assert(inspect.every(z=>risk(z)>0))
  near(rows.reduce((s,z)=>s+z.kwh,0),parseSky.fleetDay('normal',100,lost).policies[p].kwh)
  assert.equal(rows.reduce((s,z)=>s+z.heldShort.length,0),parseSky.fleetDay('normal',100,lost,'hold').policies[p].short)
 }
}
console.log('Zone opportunity and inspection checks passed')

const restored=review.inspect.find(z=>z.id===34)
near(restored.heldKwh,2.9619)
near(restored.restoredSaving,-4.3428)
assert.deepEqual(restored.short,[])
const uncertain=parseSky.zoneReview('gap',100,false,3).inspect.find(z=>z.id===34)
assert.deepEqual(uncertain.unknown,[11,12,13,14])
assert.deepEqual(uncertain.heldShort,[])
assert(review.inspect.some(z=>z.restoredSaving>0 && z.idle.length>z.restoredIdle.length))
for(const mode of ['normal','gap']){
 for(const p of [1,2,3]){
  const {eligible,inspect}=parseSky.zoneReview(mode,100,true,p)
  const rows=[...eligible,...inspect]
  const held=parseSky.fleetDay(mode,100,true,'hold').policies[p]
  near(rows.reduce((s,z)=>s+z.restoredSaving,0),held.kwh-parseSky.fleetDay(mode,100,true).policies[p].kwh)
  assert(rows.every(z=>(z.id-1)%10===3 || z.restoredSaving===0))
 }
}
console.log('Matched radio restoration checks passed')

const budget=parseSky.repairBudget
const emptyLit=review.inspect.find(z=>z.id===24)
near(budget(emptyLit,150,250).daily,507.6)
near(budget(emptyLit,150,250).limit,126900)
near(budget(restored,150,250).daily,-651.42)
assert.equal(budget(restored,150,250).limit,0)
assert.equal(budget(emptyLit,0,250).limit,0)
assert.equal(budget(uncertain,150,250).limit,null)
assert.equal(budget({...emptyLit,short:[12]},150,250).limit,null)
assert.throws(()=>budget(emptyLit,150,366))
assert.throws(()=>budget(emptyLit,-1,250))
