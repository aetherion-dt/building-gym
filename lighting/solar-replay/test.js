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

const interrupted='intermittent'
const samples=Array.from({length:24},(_,h)=>parseSky.replay(h,interrupted,simulate))
assert.deepEqual(samples.map((r,h)=>!r.usable?h:null).filter(h=>h!==null),[10,11,12,13,14,16])
assert.equal(samples[15].actual.level,77)
assert.equal(samples[16].actual.level,80)
assert.equal(samples[16].received,null)
assert.equal(samples[17].usable,true)
assert.equal(parseSky.recovery(interrupted,simulate),null)
assert.equal(parseSky.minimumLimits(interrupted,1),null)
assert.equal(parseSky.recoveryMinutes(interrupted,1120),null)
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

// Brighter returns: a slower pace takes longer and costs more, and the first step stays small.
for(const [irradiance,target,minutes,extra] of [[32,77,[2,1,0],[.705,.235,0]],[200,61,[18,9,0],[40.185,19.035,0]],[400,42,[37,18,0],[165.205,80.37,0]],[800,10,[69,34,0],[567.525,279.65,0]]]){
  const runs=[1,2,3].map(rate=>parseSky.recovery('gap',simulate,rate,irradiance,80))
  assert.deepEqual(runs.map(r=>r.target),[target,target,target])
  assert.deepEqual(runs.map(r=>r.targetMinute),minutes)
  assert.deepEqual(runs.map(r=>r.firstDrop),[1,2,80-target])
  runs.forEach((r,i)=>assert(Math.abs(r.extraWh-extra[i])<.05,irradiance+' '+r.extraWh))
}
console.log('Brighter return checks passed')

// The page: every printed figure follows from the calculation, in three languages.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const page=fs.readFileSync(path.join(__dirname,'index.html'),'utf8')
for(const lang of ['ko','en','ja']){
  const context={URLSearchParams,location:{search:'?lang='+lang},document:{documentElement:{lang:'ko'}},matchMedia:()=>({matches:false})}
  context.window=context
  vm.createContext(context)
  for(const file of ['../../floor.js','solar.js','solar-view.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context)
  const View=context.SkyView,figures=text=>[...text.matchAll(/\d[\d,]*(?:\.\d+)?/g)].map(m=>+m[0].replaceAll(',','')).sort((a,b)=>a-b)
  for(const [g,said] of [[32,[3,2,.7]],[200,[19,18,40,19]],[400,[38,37,165,38]],[800,[70,69,568,70]]]){
    assert.deepEqual(figures(View.answer(g)),said.sort((a,b)=>a-b),View.answer(g))
    for(const rate of [1,2,3]){
      const drawn=View.ramp(g,rate,600,250)
      assert(!/NaN|undefined/.test(drawn))
      assert(drawn.includes('>80%<')&&drawn.includes('>'+View.run(g,rate).target+'%<'))
    }
  }
  for(const mode of ['normal','late','gap','intermittent'])for(let h=0;h<24;h++){
    const lines=View.moment(h,mode),r=parseSky.replay(h,mode,simulate)
    assert(!/NaN|undefined/.test(lines.join()+View.day(mode,h,600,170)))
    assert(lines[0].includes(parseSky.radiation[h]+' W/m²')&&lines[1].includes(r.actual.level+'%'))
    assert.equal(/\(|（/.test(lines[1]),r.delta>0)
  }
  // 1,120 W: the reading of that day leaves the slowest pace two minutes above the limit.
  assert.equal(JSON.stringify(View.limits(1120,1,32).rows.map(row=>row.slice(1).map(cell=>figures(cell)[0]))),'[[2,1130],[1,1116],[0,1116]]')
  assert(View.limits(1120,1,32).fit.includes(View.names[1]))
  assert(View.limits(1120,2,32).fit.includes(View.names[0]))
  assert(!View.names.some(name=>View.limits(1115,10,32).fit.includes(name)))
}
assert(page.includes('value="'+parseSky.radiation[15]+'" checked'))
for(const [,id] of page.matchAll(/\$\('(\w+)'\)/g))assert(page.includes('id="'+id+'"'),id)
assert.equal(page.split('data-en="').length,page.split('data-ja="').length)
console.log('Printed figures and translations passed')
