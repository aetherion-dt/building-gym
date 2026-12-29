'use strict'
// Paired one-minute traces. Each room has its own air balance and thermostat,
// so a room can be evaluated without changing any other room's load.
function evaluateStandby(policy,options,heating=3,cooling=3.5){
 const {delay,lights,hvac}=options
 if(!Number.isInteger(delay)||delay<1||delay>60||typeof lights!=='boolean'||typeof hvac!=='boolean')throw RangeError('Invalid standby settings')
 if(![heating,cooling].every(x=>Number.isFinite(x)&&x>=1&&x<=8))throw RangeError('Invalid efficiency')
 const before=day(policy),after=day(policy,null,options)
 const rows=rooms.map(room=>{
  const original=before.history.get(room.id),trial=after.history.get(room.id)
  const load=s=>electric(s.watts,s.hvac,heating,cooling)
  const keys=['lights','heat','cool','total']
  const totals=()=>({lights:0,heat:0,cool:0,total:0})
  const base=totals(),next=totals(),delta=totals()
  let missing=0,active=0,lit=0,peak=0,peakIndex=0,occupiedImpact=null,maxW=0
  const periods=[],series=[]
  let start=null
  for(let i=0;i<lengthMinutes;i++){
   const a=original[i],b=trial[i],left=load(a),right=load(b)
   if(a.people===null||a.lost)missing++
   if(b.standby){
    if(start===null)start=i
    active++
    if(left.lights>right.lights)lit++
    if(left.total-right.total>peak){
     peak=left.total-right.total
     peakIndex=i
    }
   }else if(start!==null){
    periods.push([start,i]);start=null
   }
   if(a.people>0)occupiedImpact=Math.max(occupiedImpact??0,Math.abs(a.temperature-b.temperature))
   for(const k of keys){base[k]+=left[k]/60;next[k]+=right[k]/60}
   maxW=Math.max(maxW,left.total,right.total)
   series.push({left,right,standby:b.standby,missing:a.people===null,deltaWh:base.total-next.total})
  }
  if(start!==null)periods.push([start,lengthMinutes])
  for(const k of keys)delta[k]=base[k]-next[k]
  const endDelta=trial[lengthMinutes].temperature-original[lengthMinutes].temperature
  return {room,base,next,delta,series,maxW,missing,active,lit,peak,peakIndex:peak?peakIndex:periods[0]?.[0]??0,periods,occupiedImpact,endDelta}
 })
 rows.sort((a,b)=>b.delta.total-a.delta.total||a.room.id-b.room.id)
 return {before,after,rows,heating,cooling}
}
