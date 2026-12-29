// One-minute synthetic workday. No network, device commands or personal identifiers.
'use strict'
const rooms=levels.flatMap((l,f)=>l.rooms.filter(r=>r.size).map(r=>({...r,f})))
const lengthMinutes=660
const clock=t=>String(8+Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const defaults=()=>({smart:true,release:true,vent:true,cloud:false,conditioning:true,fault:true,repair:null,extra:0})
// 08:00–19:00 local time. The forecast supplies weather, not indoor measurements.
function workdayForecast(data,now){
 const meta=data?.properties?.meta,updated=Date.parse(meta?.updated_at)
 const hour=3600000
 if(!Number.isFinite(updated)||updated>now+600000||now-updated>12*hour||
    meta.units?.cloud_area_fraction!=='%'||meta.units?.air_temperature!=='celsius')throw Error('Invalid forecast')
 const fmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Tallinn',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
 const local=ms=>{
  const parts=Object.fromEntries(fmt.formatToParts(ms).map(p=>[p.type,p.value]))
  return [parts.year+'-'+parts.month+'-'+parts.day,+parts.hour]
 }
 const [date,h]=local(now)
 // Use the next calendar date across both daylight-saving transitions.
 const wanted=h<=8?date:new Date(Date.parse(date+'T00:00:00Z')+24*hour).toISOString().slice(0,10)
 const points=[]
 for(const row of data.properties.timeseries){
  const ms=Date.parse(row.time)
  if(!Number.isFinite(ms)||ms%hour!==0)continue
  const [day,hh]=local(ms)
  if(day!==wanted||hh<8||hh>19)continue
  const {air_temperature:temp,cloud_area_fraction:cover}=row.data.instant.details
  if(!Number.isFinite(temp)||Math.abs(temp)>80||!Number.isFinite(cover)||cover<0||cover>100||points[hh-8])throw Error('Invalid hour')
  points[hh-8]={ms,temp,cover}
 }
 for(let j=0;j<12;j++)if(!points[j]||(j&&points[j].ms-points[j-1].ms!==hour))throw Error('Incomplete workday')
 return {updated,day:wanted,points}
}
function skyAt(t,policy){
 const f=policy.forecast
 if(!f){
  const altitude=57*Math.sin(Math.PI*(t+40)/740)
  return {temp:13+7*Math.sin(Math.PI*(t-85)/720),cover:policy.cloud?100:0,az:95+t*170/660,altitude,light:Math.sin(Math.PI*(t+40)/740)}
 }
 const i=Math.min(f.points.length-2,Math.floor(t/60)),a=f.points[i],b=f.points[i+1],u=t/60-i
 const date=new Date(a.ms+u*3600000),rad=Math.PI/180
 const n=1+Math.floor((date-Date.UTC(date.getUTCFullYear(),0,1))/86400000)
 const phase=rad*360*(n-81)/364
 const correction=9.87*Math.sin(2*phase)-7.53*Math.cos(phase)-1.5*Math.sin(phase)
 const lat=59.4*rad,decl=23.44*rad*Math.sin(rad*360*(n-81)/365)
 const angle=(date.getUTCHours()+date.getUTCMinutes()/60+24.67/15+correction/60-12)*15*rad
 const vertical=Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(angle)
 const east=-Math.cos(decl)*Math.sin(angle),north=Math.cos(lat)*Math.sin(decl)-Math.sin(lat)*Math.cos(decl)*Math.cos(angle)
 return {temp:a.temp+(b.temp-a.temp)*u,cover:f.observed?a.cover:a.cover+(b.cover-a.cover)*u,altitude:Math.asin(vertical)/rad,az:(Math.atan2(east,north)/rad+360)%360,light:Math.max(0,vertical)}
}
function exposure(r,sky){
 const gain=r.rays.flat().reduce((v,[d,a,w])=>v+w*(.25+Math.max(0,Math.cos((sky.az-a)*Math.PI/180)))*Math.exp(-d/5),0)
 return Math.min(.7,gain/r.fixtures*sky.light)*(1-.0065*sky.cover)
}
// Exact one-minute update for a lumped thermal mass. W, J/K and degrees Celsius.
function heatResponse(room,ach){
 const loss=room.area*(.65+1.2*1005*3*ach/3600)
 return {loss,factor:-Math.expm1(-60*loss/(room.area*110000))/loss}
}
function heatStep(room,indoor,outdoor,ach,occupants,watts,daylight,conditioning,band=0){
 const {loss,factor}=heatResponse(room,ach)
 const gains=occupants*75+watts+room.area*daylight*34
 const error=22-indoor
 const demand=Math.sign(error)*Math.max(0,Math.abs(error)-band)
 const hvac=conditioning?Math.max(-90,Math.min(90,demand*28))*room.area:0
 const net=gains+hvac-loss*(indoor-outdoor)
 return {next:indoor+net*factor,hvac,gains}
}
function stepAir(ppm,count,volume,ach){
 const k=ach/60
 return ppm+(count*300/volume-k*(ppm-420))*(-Math.expm1(-k))/k
}
function day(policy,lightDelay=null,trial=null){
 if(lightDelay!==null&&(!Number.isInteger(lightDelay)||lightDelay<1))throw RangeError('Invalid delay')
 const history=new Map()
 const sky=Array.from({length:lengthMinutes+1},(_,i)=>skyAt(i,policy))
 const totals=Array.from({length:lengthMinutes+1},()=>({watts:0,scheduled:0,people:0,unknown:0,returned:0,peak:0,kept:0}))
 const full=rooms.reduce((n,r)=>n+r.fixtures*30,0)
 for(const r of rooms){
  const seed=policy.seed?.room===r.id?policy.seed:null
  let litVacancy=0,vacancy=0
  let temperature=seed?.temperature??21,freeTemp=temperature
  let bookedTemp=temperature,allDayTemp=temperature
  let co2=seed?.co2??510,baseCO2=co2,empty=0,ever=false,returned=false
  const series=[]
  for(let t=0;t<=lengthMinutes;t++){
   const hour=Math.floor(t/60)+8, m=t%60, key=r.index
   if(!m){empty=0;ever=false;returned=false}
   const scheduled=hour>=9&&hour<18&&hour!==12&&((key+hour)%4!==0||r.id===52)
   const absent=(hour===10&&r.id===52)||(r.id!==52&&(key*5+hour)%7===0)
   const n=Math.min(r.size,Math.max(1,(r.id===52?r.size-2:Math.ceil(r.size*(.38+.13*((hour+key)%5))))+policy.extra))
   const occupants=scheduled&&!absent&&m>=3&&m<52?n:0
   const lost=policy.fault&&r.id===52&&t>=362&&t<Math.min(400,policy.repair??400)
   const people=lost?null:occupants
   if(people>0)ever=true
   empty=people===0?empty+1:0
   if(policy.release&&scheduled&&!ever&&empty>=10&&m>=10)returned=true
   const reserved=scheduled&&!returned
   const daylight=exposure(r,sky[t])
   let output=!policy.smart||lost?100:people===0?(reserved?30:0):Math.max(15,85-Math.round(daylight*100))
   // Count consecutive minutes under the original policy. Missing counts
   // reset the timer, as does normal switch-off. Keep it across the hour.
   litVacancy=people===0&&!lost&&output>0?litVacancy+1:0
   if(lightDelay!==null&&litVacancy>lightDelay)output=0
   // Only confirmed vacancy advances standby. A new arrival or a lost reading
   // restores the normal thermostat and lighting rules at this minute.
   vacancy=people===0&&!lost?vacancy+1:0
   const standby=!!trial&&vacancy>trial.delay
   if(standby&&trial.lights)output=0
   const watts=r.fixtures*30*output/100
   const ach=!policy.vent ? .5:lost||co2>=920?6:people?3:.5
   const thermal=heatStep(r,temperature,sky[t].temp,ach,occupants,watts,daylight,policy.conditioning,standby&&trial.hvac?2:0)
   // Keep exogenous loads identical. Re-simulate the heating response to each lighting policy.
   const bookedWatts=scheduled?r.fixtures*30:0,allWatts=r.fixtures*30
   const bookedHeat=heatStep(r,bookedTemp,sky[t].temp,ach,occupants,bookedWatts,daylight,policy.conditioning)
   const allHeat=heatStep(r,allDayTemp,sky[t].temp,ach,occupants,allWatts,daylight,policy.conditioning)
   bookedTemp=bookedHeat.next;allDayTemp=allHeat.next
   const state={bookedWatts,bookedHVAC:bookedHeat.hvac,allWatts,allHVAC:allHeat.hvac,temperature,freeTemp,hvac:thermal.hvac,gains:thermal.gains,t,people,lost,returned,reserved,output,watts,ach,daylight,co2,baseCO2}
   if(trial)state.standby=standby
   series.push(state)
   freeTemp=heatStep(r,freeTemp,sky[t].temp,ach,occupants,watts,daylight,false).next
   temperature=thermal.next
   const a=totals[t]
   a.scheduled+=scheduled?r.fixtures*30:0;a.watts+=watts;a.unknown+=Number(lost);a.people+=people??0
   a.returned+=Number(returned);a.kept+=Number(reserved);a.peak=Math.max(a.peak,co2)
   co2=stepAir(co2,occupants,r.area*3,ach)
   baseCO2=stepAir(baseCO2,occupants,r.area*3,.5)
  }
  history.set(r.id,series)
 }
 const energy=totals.slice(0,-1).reduce((s,a)=>s+a.watts,0)/60000
 const base=full*lengthMinutes/60000
 const calendar=totals.slice(0,-1).reduce((s,a)=>s+a.scheduled,0)/60000
 return {sky,history,totals,full,base,calendar,energy,saved:base-energy}
}
function economics(saved,cost,price,days,service,rate){
 const gross=saved*days*price,net=gross-service
 const cash=[-cost]
 for(let y=1;y<=5;y++)cash.push(cash[y-1]+net/(1+rate/100)**y)
 return {gross,net,cash,npv:cash[5],payback:net>0?cost/net:null}
}

// Thermal output is signed. Split by room before converting to electric input.
function electric(watts,hvac,heating,cooling){
 const heat=Math.max(0,hvac)/heating,cool=Math.max(0,-hvac)/cooling
 return {lights:watts,heat,cool,total:watts+heat+cool}
}
function energyLedger(run,reference='schedule',heating=3,cooling=3.5){
 if(![heating,cooling].every(n=>Number.isFinite(n)&&n>=1&&n<=8))throw RangeError('Invalid COP')
 if(!['schedule','full'].includes(reference))throw RangeError('Invalid reference')
 const empty=()=>({lights:0,heat:0,cool:0,total:0})
 const pair=()=>({active:empty(),reference:empty()})
 const hours=Array.from({length:11},()=>({...pair(),peak:-1,minute:0,room:0}))
 const daily=pair(),power=[]
 const byRoom=new Map(Array.from(run.history.keys(),id=>[id,{id,...pair(),minute:0,peakDelta:0,unknown:0}]))
 function add(dest,source){
  for(const k of ['lights','heat','cool','total'])dest[k]+=source[k]/60000
 }
 const full=reference==='full'
 let peakHour=0
 for(let minute=0;minute<lengthMinutes;minute++){
  const i=Math.floor(minute/60),hour=hours[i]
  let watts=0,strongest=-1,room
  for(const [id,series] of run.history){
   const r=series[minute]
   const now=electric(r.watts,r.hvac,heating,cooling)
   const base=electric(full?r.allWatts:r.bookedWatts,full?r.allHVAC:r.bookedHVAC,heating,cooling)
   add(hour.active,now);add(hour.reference,base)
   add(daily.active,now);add(daily.reference,base)
   const zone=byRoom.get(id)
   add(zone.active,now);add(zone.reference,base)
   if(r.lost||r.people==null)zone.unknown++
   const delta=now.total-base.total
   if(Math.abs(delta)>Math.abs(zone.peakDelta)){zone.peakDelta=delta;zone.minute=minute}
   watts+=now.total
   if(now.total>strongest){strongest=now.total;room=id}
  }
  power.push(watts)
  if(watts>hour.peak){
   hour.peak=watts;hour.minute=minute;hour.room=room
   if(watts>hours[peakHour].peak)peakHour=i
  }
 }
 return {daily,hours,peakHour,power,heating,cooling,byRoom}
}

// Each hourly sunshine sum belongs to the preceding interval. Its complement
// supplies a dimming proxy, never a measured cloud fraction.
function observedDay(row){
 const [start,temp,sun]=row
 if(temp.length!==12||sun.length!==11||!Number.isInteger(start)||
  !temp.every(v=>Number.isFinite(v)&&Math.abs(v)<=60)||
  !sun.every(v=>Number.isFinite(v)&&v>=0&&v<=60))throw Error('Incomplete archive day')
 return {observed:true,day:new Date(start*1000).toISOString().slice(0,10),
  points:temp.map((v,i)=>({temp:v,ms:(start+i*3600)*1000,cover:100*(1-sun[Math.min(10,i)]/60)}))}
}

// Continuous intervals in a simulated workday. Unknown counts break a run.
function lightingWindows(run,wait){
 if(!Number.isInteger(wait)||wait<1)throw new RangeError('Positive whole minutes required')
 let offline=0,unknownMinutes=0
 const events=[]
 for(const [room,readings] of run.history){
  let current=null
  const finish=()=>{
   if(current&&current.end-current.start>=wait)events.push(current)
   current=null
  }
  for(let i=0;i<lengthMinutes;i++){
   const r=readings[i]
   if(r.lost||r.people==null){
    offline+=r.watts/60;unknownMinutes++
    finish();continue
   }
   if(r.people!==0||r.watts<=0){finish();continue}
   if(!current)current={room,start:i,end:i,wh:0,after:0,held:0}
   current.end=i+1
   current.wh+=r.watts/60
   if(i>=current.start+wait)current.after+=r.watts/60
   if(r.reserved)current.held++
  }
  finish()
 }
 events.sort((a,b)=>Math.round((b.wh-a.wh)*1e6)||a.start-b.start||a.room-b.room)
 return {events,offline,unknownMinutes,wattHours:events.reduce((s,e)=>s+e.wh,0)}
}

function trialLighting(run,policy,wait,heating,cooling){
 const result=lightingWindows(run,wait)
 const comparison=day(policy,wait)
 let lights=0,hvac=0
 for(const [room,series] of run.history){
  const after=comparison.history.get(room)
  for(let i=0;i<lengthMinutes;i++){
   const a=series[i],b=after[i]
   lights+=(a.watts-b.watts)/60
   hvac+=(electric(0,b.hvac,heating,cooling).total-electric(0,a.hvac,heating,cooling).total)/60
  }
 }
 return {...result,lights,hvac,net:lights-hvac}
}
