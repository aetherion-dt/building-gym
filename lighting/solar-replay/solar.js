;(() => {
 // Source: MeteoSwiss, CC BY. KLO t_recent, 2026-12-20 UTC, hourly samples.
 const radiation=[2, 2, 1, 2, 1, 2, 1, 2, 12, 19, 47, 47, 59, 42, 67, 32, 2, 1, 1, 2, 1, 2, 1, 1]
 // A malformed source record is different from an injected communication fault.
 function checkRecord(values){
  if(!Array.isArray(values)||values.length!==24)return '정시 표본 24개가 필요합니다.'
  for(let h=0;h<24;h++){
   const g=values[h]
   if(!Number.isInteger(g)||g<0||g>1600)return h+'시 UTC 일사량을 확인하세요.'
  }
  return ''
 }
 const issue=checkRecord(radiation)
 // One fixed 30 W light and 47 dimmable lights in an occupied window zone.
 function simulate({irradiance}){
  const daylight=Math.round(75*Math.min(1,irradiance/800))
  const level=Math.max(10,80-daylight)
  return {zones:[{level,watts:30+47*30*level/100}]}
 }
 const validAge=age=>age>=0&&age<=30*60000
 function observation(h,mode){
  if(!Number.isInteger(h)||h<0||h>23)throw RangeError('hour')
  if(!['normal','late','gap','intermittent'].includes(mode))throw RangeError('mode')
  const fault=(h>=10&&h<15&&mode!=='normal')||(mode==='intermittent'&&h===16)
  const age=fault&&mode==='late'?60:0
  const received=fault&&mode!=='late'?null:radiation[h-age/60]
  const usable=received!==null&&validAge(age*60000)
  return {received,usable}
 }
 // Retrospective evidence for the fixed 15:00 comparison, never a live control rule.
 function canCompare(mode){
  return mode!=='normal'&&observation(15,mode).usable&&observation(16,mode).usable
 }
 function replay(h,mode,simulate){
  if(issue)throw Error(issue)
  const {received,usable}=observation(h,mode)
  const zone=g=>simulate({floors:1,irradiance:g}).zones[0]
  const baseline=zone(radiation[h])
  const actual=usable?baseline:zone(0)
  return {baseline,actual,received,usable,delta:Number((actual.watts-baseline.watts).toFixed(1))}
 }
 function transitions(mode){
  const events=[]
  let prior=replay(0,mode,simulate)
  for(let h=1;h<radiation.length;h++){
   const current=replay(h,mode,simulate)
   if(current.usable!==prior.usable){
    events.push({
     hour:h,
     state:current.usable?'resumed':current.received===null?'missing':'late',
     normal:[prior.baseline.level,current.baseline.level],
     selected:[prior.actual.level,current.actual.level]
    })
   }
   prior=current
  }
  return events
 }
 function explainChange(h,mode){
  if(h===0)return null
  const prev=replay(h-1,mode,simulate)
  const now=replay(h,mode,simulate)
  const watts=n=>Number(n.toFixed(1))
  return {
   daylight:watts(now.baseline.watts-prev.baseline.watts),
   fault:watts(now.delta-prev.delta),
   total:watts(now.actual.watts-prev.actual.watts)
  }
 }
 function screenLimit(mode,limit){
  if(!Number.isFinite(limit)||limit<0)throw RangeError('limit')
  const crossings=[],worsened=[]
  let existing=0
  radiation.forEach((_,h)=>{
   const {baseline,actual}=replay(h,mode,simulate)
   if(baseline.watts>limit){
    existing++
    if(actual.watts>baseline.watts)worsened.push({
     hour:h,before:baseline.watts-limit,after:actual.watts-limit,
     increase:Number((actual.watts-baseline.watts).toFixed(1))
    })
   }
   else if(actual.watts>limit)crossings.push(h)
  })
  return {existing,crossings,worsened}
 }
 // The reading that returns stays constant. Each step happens at the start of a minute; rate 3 means one step.
 function recovery(mode,simulate,step=1,irradiance=radiation[15],minutes=10){
  if(!canCompare(mode))return null
  if(![1,2,3].includes(step))throw RangeError('step')
  const start=replay(14,mode,simulate).actual
  const target=simulate({floors:1,irradiance}).zones[0]
  const drop=step===3?start.level-target.level:step
  const levels=Array.from({length:minutes},(_,i)=>Math.max(target.level,start.level-(i+1)*drop))
  // Fixed occupancy and excluded fixture count make watts linear in level.
  const span=start.level-target.level
  const watts=levels.map(l=>target.watts+(start.watts-target.watts)*(l-target.level)/(span||1))
  const instantWh=target.watts*minutes/60
  const gradualWh=watts.reduce((a,b)=>a+b,0)/60
  return {watts,firstDrop:start.level-levels[0],targetMinute:levels.indexOf(target.level),levels,start:start.level,target:target.level,instantWh,gradualWh,extraWh:gradualWh-instantWh}
 }
 function recoveryMinutes(mode,limit,irradiance=radiation[15],minutes=10){
  if(!Number.isFinite(limit)||limit<0)throw RangeError('limit')
  if(!canCompare(mode))return null
  return [1,2,3].map(rate=>{
   const {watts}=recovery(mode,simulate,rate,irradiance,minutes)
   return watts.filter(w=>Number(w.toFixed(6))>limit).length
  })
 }
 function checkBudget(allowed){
  if(!Number.isInteger(allowed)||allowed<0||allowed>10)throw RangeError('allowed')
 }
 function minimumLimits(mode,allowed,irradiance=radiation[15],minutes=10){
  checkBudget(allowed)
  if(!canCompare(mode))return null
  return [1,2,3].map(rate=>{
   // Equality is allowed. Skip the highest samples covered by the time budget.
   const {watts}=recovery(mode,simulate,rate,irradiance,minutes)
   const threshold=watts.slice().sort((a,b)=>b-a)[allowed]??0
   return Number(threshold.toFixed(6))
  })
 }
 function slowestFit(minutes,allowed){
  checkBudget(allowed)
  const index=minutes.findIndex(n=>n<=allowed)
  return index<0?null:index+1
 }
 const api={radiation,checkRecord,simulate,observation,replay,transitions,explainChange,screenLimit,recovery,recoveryMinutes,minimumLimits,slowestFit}
 if(typeof module!=='undefined')module.exports=api
 else window.Sky=api
})()
