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
// The page's own wording and numbers, in every language.
const page=fs.readFileSync('index.html','utf8')
function load(lang){
  const context={URLSearchParams,location:{search:'?lang='+lang},document:{documentElement:{lang:'en'}},matchMedia:()=>({matches:false})}
  context.window=context
  vm.createContext(context)
  for(const file of ['floor.js','climate.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context)
  return context.Climate
}
const numbers=text=>[...text.matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0]).sort((x,y)=>x-y)
for(const lang of ['ko','en','ja']){
  const Climate=load(lang)
  // [conditions, kWh, kWh, change, uncomfortable hours, numbers in the sentence]
  for(const [args,a,b,share,bad,said] of [
    [[42,'summer',6],'106.3','70.6','−34%',[0,6],[34,44,6]],
    [[42,'winter',6],'205.6','160.9','−22%',[0,13],[22,44,13]],
    [[42,'winter',2],'112.0','109.3','−2%',[44,44],[2]],
    [[42,'summer',6,7,'offline'],'106.3','106.3','0%',[0,0],[]],
    [[42,'summer',6,7,'morning'],'106.3','81.2','−24%',[0,0],[24]],
    [[42,'summer',6,7,'online','morning'],'101.9','67.1','−34%',[14,22],[34,14,22]],
    [[42,'summer',6,7,'online','offline'],'0.0','0.0','0%',[44,44],[44]],
    [[42,'winter',0],'0.0','0.0','0%',[44,44],[44]]
  ]){
    const run=evaluate(...args),t=Climate.totals(run)
    assert.deepEqual([Climate.energy(t.a.kwh),Climate.energy(t.b.kwh),Climate.change(t.share),t.a.bad,t.b.bad],[a+'\u00a0kWh',b+'\u00a0kWh',share,...bad],args.join())
    // The percentage follows from the two printed totals.
    assert.equal(t.share,+a?Math.round(100*(a-b)/a):0)
    const answer=Climate.answer(run)
    assert.deepEqual(numbers(lang==='ja'?answer.replace('2室',''):answer),said.sort((x,y)=>x-y),answer)
    if(lang!=='ko')assert.doesNotMatch(answer,/[가-힣]/)
    // Every uncomfortable hour is one dot, and no coordinate is missing.
    let dots=0
    for(let day=0;day<7;day++)for(const width of [280,900]){
      const drawing=Climate.chart(run,day,20,width,140)
      assert.doesNotMatch(drawing,/NaN|Infinity|undefined/)
      // A day with a lost signal says so in words, not only by color.
      assert.equal(/신호 끊김|Signal lost|信号断/.test(drawing),drawing.includes('class="lost"'))
      dots+=drawing.split('class="miss"').length-1
    }
    assert.equal(dots,2*(bad[0]+bad[1]))
    const week=Climate.week(run)
    for(const k of [0,1]){
      assert.equal(week.reduce((sum,day)=>sum+day[k].bad,0),bad[k])
      assert(Math.abs(week.reduce((sum,day)=>sum+day[k].kwh,0)-[a,b][k])<.36)
    }
  }
  // The opening hour shows one office running and the other one off.
  const {title,rooms}=Climate.moment(evaluate(),2*24+20)
  assert.match(title,/20:00$/)
  assert.match(rooms[0],/0\.7.kW · 23\.0.°C$/)
  assert.doesNotMatch(rooms[1],/kW/)
}
// "Over 400 other summer weeks the saving was 30–38% with 1–10 uncomfortable hours", all within three hours of arrival.
const weeks=Array.from({length:400},(_,seed)=>evaluate(seed))
const saving=weeks.map(r=>Math.round(100*(1-r.occupancy.kWh/r.baseline.kWh))),missed=weeks.map(r=>r.occupancy.discomfort)
assert.deepEqual([saving,missed].map(list=>[Math.min(...list),Math.max(...list)]),[[30,38],[1,10]])
assert.match(page.replaceAll('\u2060',''),/30–38% with 1–10 uncomfortable hours/)
for(const run of [...weeks,...weeks.map(r=>evaluate(r.seed,'winter'))]){
  let since=-1
  run.inputs.forEach(({occupied},i)=>{
    since=occupied?since+1:-1
    if(occupied&&Math.abs(run.occupancy.trace[i].temp-22)>2)assert(since<3)
  })
}
// Every element the script asks for exists, and every text has its two translations.
const script=page.split('<script>')[1]
for(const [,id] of script.matchAll(/\$\('(\w+)'\)/g))assert(page.includes('id="'+id+'"'),id)
assert.equal(page.split('data-ko="').length,page.split('data-ja="').length)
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

// Visitors who ask for less motion see still air until they switch it on.
const home=require('node:fs').readFileSync(require('node:path').join(__dirname,'index.html'),'utf8')
assert(home.includes('id="air"')&&home.includes("$('air').checked=!reduced.matches"))
console.log('Reduced motion check passed')
