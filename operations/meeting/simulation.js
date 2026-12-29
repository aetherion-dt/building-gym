'use strict'
// R52. Weather is from an hourly station archive. The people, lights and controller
// are simulated at a one-minute interval. The two runs share all external inputs.
const meetingTrial=(()=>{
 const start=405 // minutes since 08:00 in Tallinn
 const duration=110
 const room=rooms.find(r=>r.id===52)
 // The R52 windows share a single IFC bearing. Rotate the sky into the
 // fixed floor plan, keeping station time and the actual solar azimuth intact.
 const reference=room.rays[0][0][1]
 const bearings=['ifc',0,90,180,270],shades=[100,45,12]
 const days=['2025-07-01','2025-07-05','2025-01-18']
 const clip=(value,a,b)=>Math.max(a,Math.min(b,value))
 const people=(t,c)=>{
  if(c.story==='absent')return 0
  const leave=c.extend?80:65
  return clip(Math.min(t-13,leave-t),0,c.count)
 }
 function loadAt(station,sky,rotation,blind,on,auto,lost,count,target){
  // Preserve the reference curve. Only the clear-sky share
  // of the solar gain changes with orientation. The shade affects both
  // diffuse and direct light and is a simplified solar gain multiplier.
  const base=exposure(room,station)
  const sunlight=blind*(base+(rotation?(exposure(room,sky)-base)*(1-sky.cover/100):0))
  const demand=room.rays.map(rays=>{
   // A bounded control signal, not lux. Use each point's window bearing,
   // a 1.9 m head-to-workplane gap and a soft edge at the reach of direct sun.
   const incident=clip(blind*rays.reduce((sum,[d,bearing,width])=>{
    const facing=Math.max(0,Math.cos((sky.az-bearing)*Math.PI/180))
    const reach=1.9*facing/Math.tan(Math.max(.1,sky.altitude)*Math.PI/180)
    const direct=clip(.5+(reach-d)/.9,0,1)*facing*(1-sky.cover/100)
    const diffuse=Math.exp(-d/3.8)*(1-.68*sky.cover/100)
    return sum+clip(width/4,0,1)*(.84*direct+.92*diffuse)*sky.light
   },0),0,.85)
   const output=!on?0:!auto||lost?100:count===0?30:clip(target-Math.round(incident*100),15,100)
   return {output,incident,watts:30*output/100}
  })
  const watts=demand.reduce((v,p)=>v+p.watts,0)
  return {sunlight,demand,watts}
 }
 function run(opts={},archive=seasonData.records){
  const c={story:'regular',weather:0,count:8,extend:false,mode:'work',delay:5,bearing:'ifc',shade:100,...opts}
  if(!bearings.includes(c.bearing)||!shades.includes(c.shade)||
     !['regular','absent','lost'].includes(c.story)||!['work','present','bright'].includes(c.mode)||
     ![4,6,8].includes(c.count)||![3,5,10].includes(c.delay)||typeof c.extend!=='boolean'||
     !Number.isInteger(c.weather)||!days[c.weather])throw RangeError('Meeting inputs')
  if(c.story==='absent')c.extend=false
  const date=days[c.weather],source=archive.find(d=>new Date(d[0]*1000).toISOString().slice(0,10)===date)
  if(!source)throw Error('No matching weather record')
  const forecast=observedDay(source)
  const outside=Array.from({length:duration+1},(_,t)=>skyAt(start+t,{forecast}))
  const rotation=c.bearing==='ifc'?0:reference-c.bearing
  const blind=c.shade/100
  const end=c.extend?90:75
  function simulate(auto){
   const frames=[],wh={lights:0,heat:0,cool:0,total:0}
   let air=510,temperature=21.2,empty=0,released=null,arrived=false,missing=0
   let peak=0,dimmed=0,vent=false
   for(let t=0;t<=duration;t++){
    const station=outside[t]
    const sky=rotation?{...station,az:(station.az+rotation+360)%360}:station
    const peopleHere=people(t,c)
    const lost=c.story==='lost'&&t>=54&&t<78
    const count=lost?null:peopleHere
    if(lost)missing++
    if(count>0)arrived=true
    // Time at zero starts with the first clear reading. Count the full minutes
    // since that reading. Unknown is never a confirmed empty room.
    if(count!==0||(!arrived&&t<15))empty=0
    const hasBooking=t<end
    const expired=auto&&t>=15&&count===0&&empty>=(arrived?c.delay:10)
    if(released===null&&hasBooking&&expired)released=t
    const active=hasBooking&&released===null
    const standby=auto&&t<90&&count===0&&(expired||released!==null)
    const on=auto?lost||peopleHere>0||(active&&t>=10):t>=10&&hasBooking
    const target=c.mode==='present'?56:c.mode==='bright'?100:85
    const {sunlight,demand,watts}=loadAt(station,sky,rotation,blind,on,auto,lost,count,target)
    // The fresh air schedule is shared to isolate the lighting and HVAC impact.
    if(air>=700)vent=true
    if(air<650)vent=false
    const ach=lost||vent?6:peopleHere?2.2:t>=9&&t<15?1.5:.5
    const thermal=heatStep(room,temperature,sky.temp,ach,peopleHere,watts,sunlight,true,standby?2:0)
    const power=electric(watts,thermal.hvac,3,3.5)
    frames.push({t,sky,rotation,blind,solarGain:sunlight,count,air,temperature,ach,active,standby,released,points:demand,power,energy:wh.total})
    if(t===duration)break

    if(count>0&&watts<room.fixtures*30)dimmed++
    if(count===0&&(arrived||t>=15))empty++
    for(const key of Object.keys(wh))wh[key]+=power[key]/60
    peak=Math.max(peak,power.total)
    air=stepAir(air,peopleHere,room.area*3,ach)
    temperature=thermal.next
   }
   return {frames,wh,peak,missing,released,dimmed}
  }
  const fixed=simulate(false),smart=simulate(true)
  const savings=fixed.wh.total-smart.wh.total
  const difference=smart.frames.map((v,i)=>fixed.frames[i].power.total-v.power.total)
  const occupied=smart.frames.filter(v=>v.count>0)
  const maxShift=occupied.length?Math.max(...occupied.map(v=>Math.abs(v.temperature-fixed.frames[v.t].temperature))):null
  const maxGap=difference.indexOf(Math.max(...difference))
  const stops=c.story==='absent'?[0,10,15,25,90]:c.story==='lost'?[0,15,54,78,(c.extend?80:78)+c.delay]:[0,15,43,c.extend?80:65,(c.extend?80:65)+c.delay]
  return {settings:c,room,date,duration,start,fixed,smart,savings,maxGap,maxShift,stops,source}
 }
 // Vary only the weather record. Reuse the open trial and leave its clock untouched.
 function compareDays(trial,archive=seasonData.records){
  return days.map((day,weather)=>day===trial.date?trial:run({...trial.settings,weather},archive))
 }
 return {duration,days,start,room,reference,bearings,shades,loadAt,run,compareDays}
})()
