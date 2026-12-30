'use strict'
// R52. Plan against a recorded day, then replay the chosen schedule through
// the same minute model as the fixed blind. No connection to an actuator.
const blindDay=(()=>{
 const {room,bearings,shades,reference,loadAt,days}=meetingTrial
 const minutes=1440
 const blocks=[[540,625,6],[660,715,4],[790,865,6],[900,950,8],[990,1050,4]]
 const attendance=t=>blocks.reduce((n,[a,b,size])=>n+Math.max(0,Math.min(size,t-a+1,b-t)),0)
 function skySeries(record,date){
  const [start,temp,sun]=record
  const expected=seasonData.records.find(r=>new Date(r[0]*1000).toISOString().slice(0,10)===date)
  if(!expected||start+28800!==expected[0]||temp.length!==25||sun.length!==24||
     !temp.every(x=>Number.isFinite(x)&&Math.abs(x)<=60)||
     !sun.every(x=>Number.isFinite(x)&&x>=0&&x<=60)||
     !expected[1].every((v,i)=>temp[i+8]===v)||!expected[2].every((v,i)=>sun[i+8]===v))
   throw RangeError('Incomplete or mismatched local day')
  const points=temp.map((v,i)=>({ms:(start+i*3600)*1000,temp:v,cover:100*(1-(sun[i]??0)/60)}))
  const policy={forecast:{observed:true,points}}
  return Array.from({length:minutes},(_,t)=>skyAt(t,policy))
 }
 // An open blind outside 06–20, with at most two successive shaded levels.
 // Include constant schedules too. Fewer movements win ties.
 function* candidates(){
  for(const v of shades)yield Array(24).fill(v)
  for(let a=6;a<20;a++)for(let b=a+1;b<=20;b++)for(const v of [45,12]){
   const row=Array(24).fill(100).fill(v,a,b)
   yield row
   for(let c=a+1;c<b;c++)yield row.slice().fill(v===45?12:45,c,b)
  }
 }
 const changes=plan=>plan.flatMap((v,h)=>h&&plan[h-1]!==v?[h]:[])
 const wattsLimit=90*room.area,gain=28*room.area
 function solve(weather,bearing,records=blindRecords){
  if(!Number.isInteger(weather)||!days[weather]||!records[weather]||!bearings.includes(bearing))throw RangeError('Daily inputs')
  const date=days[weather],rotation=bearing==='ifc'?0:reference-bearing
  let air=470,vent=false
  const rows=skySeries(records[weather],date).map((station,t)=>{
   const sky=rotation?{...station,az:(station.az+rotation+360)%360}:station
   const count=attendance(t)
   if(air>=700)vent=true
   if(air<650)vent=false
   const ach=vent?6:count?2.2:.5
   const state={sky,count,ach,air,rotation,t,band:t>=480&&t<1140?0:1}
   air=stepAir(air,count,room.area*3,ach)
   return state
  })
  // Precompute exogenous loads once. Reuse the exact temperature recurrence
  // through each hour boundary instead of optimizing independent snapshots.
  const factor=new Float64Array(minutes),loss=new Float64Array(minutes)
  const outdoor=new Float64Array(minutes),band=new Float64Array(minutes)
  const data=shades.map(pct=>{
   const input=new Float64Array(minutes),electricity=new Float64Array(minutes)
   const point=rows.map(({sky,t,count,rotation,ach,band:width})=>{
    const station=rotation?{...sky,az:(sky.az-rotation+360)%360}:sky
    const r=loadAt(station,sky,rotation,pct/100,count>0,true,false,count,85)
    if(pct===100){
     const response=heatResponse(room,ach)
     factor[t]=response.factor;loss[t]=response.loss;outdoor[t]=sky.temp;band[t]=width
    }
    input[t]=count*75+r.watts+room.area*r.sunlight*34
    electricity[t]=r.watts
    return r
   })
   return {point,input,electricity}
  })
  function score(plan){
   let temp=22,sum=0,comfort=0
   for(let h=0;h<24;h++){
    const {electricity,input}=data[shades.indexOf(plan[h])]
    for(let t=h*60;t<(h+1)*60;t++){
     const err=22-temp
     const demand=err>band[t]?err-band[t]:err< -band[t]?err+band[t]:0
     const hvac=Math.min(wattsLimit,Math.max(-wattsLimit,demand*gain))
     if(rows[t].count)comfort=Math.max(comfort,Math.abs(err))
     sum+=electricity[t]+(hvac>0?hvac/3:-hvac/3.5)
     temp+=(input[t]+hvac-loss[t]*(temp-outdoor[t]))*factor[t]
    }
   }
   return {plan,wh:sum/60,comfort,temp,changes:changes(plan)}
  }
  let best,open,checked=0,eligible=0
  for(const plan of candidates()){
   const result=score(plan)
   checked++
   if(!open)open=result
   // Limit carry-over and reject plans with worse occupied peak deviation.
   if(Math.abs(open.temp-result.temp)>.05||result.comfort>open.comfort+1e-8)continue
   eligible++
   if(!best||result.wh<best.wh-1e-6||
      (Math.abs(result.wh-best.wh)<1e-6&&result.changes.length<best.changes.length))best=result
  }
  function replay(plan){
   const wh={lights:0,heat:0,cool:0,total:0}
   let temperature=22,peak=0,comfort=0
   const frames=rows.map(row=>{
    const {t,sky,ach,count,band}=row
    const pct=plan[Math.floor(t/60)]
    const {sunlight,demand,watts}=data[shades.indexOf(pct)].point[t]
    const step=heatStep(room,temperature,sky.temp,ach,count,watts,sunlight,true,band)
    const power=electric(watts,step.hvac,3,3.5)
    const frame={...row,temperature,energy:wh.total,blind:pct/100,points:demand,solarGain:sunlight,power}
    if(count)comfort=Math.max(comfort,Math.abs(temperature-22))
    temperature=step.next
    peak=Math.max(peak,power.total)
    for(const key in wh)wh[key]+=power[key]/60
    return frame
   })
   return {frames,plan,wh,peak,comfort,end:temperature,changes:changes(plan)}
  }
  const smart=replay(best.plan)
  if(Math.abs(smart.wh.total-best.wh)>1e-6)throw Error('Schedule replay mismatch')
  const fixed=new Map()
  function compare(shade){
   if(!shades.includes(shade))throw RangeError('Blind transmission')
   if(!fixed.has(shade))fixed.set(shade,replay(Array(24).fill(shade)))
   const baseline=fixed.get(shade)
   return {settings:{weather,bearing,shade},smart,fixed:baseline,hourly:hourly(smart,baseline),date,duration:1439,checked,eligible}
  }
  return {compare}
 }
 function hourly(smart,fixed){
  const rows=Array.from({length:24},(_,hour)=>{
   let lights=0,heat=0,cool=0
   for(let t=hour*60;t<(hour+1)*60;t++){
    const a=smart.frames[t].power,b=fixed.frames[t].power
    lights+=(a.lights-b.lights)/60
    heat+=(a.heat-b.heat)/60
    cool+=(a.cool-b.cool)/60
   }
   const hvac=heat+cool,total=lights+hvac
   return {hour,lights,heat,cool,hvac,total,reversed:lights*total<0&&Math.abs(total)>=.05}
  })
  // Do not offer a jump to a change that displays as zero at 0.1 Wh.
  let saving=null,rise=null
  for(const r of rows){
   if(r.total<=-.05&&(!saving||r.total<saving.total))saving=r
   if(r.total>=.05&&(!rise||r.total>rise.total))rise=r
  }
  // Prefer a reversal of the lighting trend, then the largest HVAC change.
  const offsets=rows.filter(r=>r.lights*r.hvac<0&&Math.min(Math.abs(r.lights),Math.abs(r.hvac))>=.05)
   .sort((a,b)=>Number(b.reversed)-Number(a.reversed)||Math.abs(b.hvac)-Math.abs(a.hvac)||a.hour-b.hour)
  const largest=rows.reduce((best,r)=>Math.abs(r.total)>=.05&&(!best||Math.abs(r.total)>Math.abs(best.total))?r:best,null)
  return {rows,saving,rise,offsets,largest}
 }
 // Occupied point-minutes use the same rounded daylight credit as loadAt.
 function coverage(frames){
  if(frames.length!==minutes)return null
  let samples=0,met=0,credit=0
  for(let t=0;t<minutes;t++){
   const f=frames[t]
   if(f?.t!==t||!Number.isInteger(f.count)||f.count<0)return null
   if(!f.count)continue
   if(f.points?.length!==room.rays.length)return null
   for(const p of f.points){
    if(!Number.isFinite(p?.incident)||!Number.isFinite(p.output)||p.incident<0||p.incident>.85||p.output<0||p.output>100)return null
    const natural=Math.round(100*p.incident)
    samples++;credit+=natural
    if(natural+p.output>=85)met++
   }
  }
  return samples?{samples,met,credit:credit/samples}:null
 }
 function alternatives(solver,hour){
  const open=solver.compare(100).fixed
  return [null,...shades].map(shade=>{
   const run=shade===null?solver.compare(100).smart:solver.compare(shade).fixed
   const wh=run.wh
   const slice=run.frames.slice(hour*60,hour*60+60)
   return {shade,lights:wh.lights,hvac:wh.heat+wh.cool,total:wh.total,
    hourWh:slice.reduce((s,f)=>s+f.power.total/60,0),coverage:coverage(run.frames),
    outside:Math.abs(run.end-open.end)>.05||run.comfort>open.comfort+1e-8}
  })
 }
 function entry(params){
  const hour=params.get('hour'),lamp=params.get('lamp')
  return {hour:/^(?:[01]?\d|2[0-3])$/.test(hour)?Number(hour):null,
   lamp:/^[1-7]$/.test(lamp)?Number(lamp):null,compare:params.get('compare')==='1'}
 }
 return {solve,candidates,attendance,hourly,coverage,alternatives,entry}
})()
