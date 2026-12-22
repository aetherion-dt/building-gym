// One-minute synthetic workday. No network, device commands or personal identifiers.
'use strict'
const rooms=levels.flatMap((l,f)=>l.rooms.filter(r=>r.size).map(r=>({...r,f})))
const lengthMinutes=660
const clock=t=>String(8+Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const defaults=()=>({smart:true,release:true,vent:true,cloud:false,fault:true,repair:null,extra:0})
function solar(r,t,cloud){
 const az=95+t*170/660
 const height=Math.sin(Math.PI*(t+40)/740)
 const gain=r.rays.flat().reduce((v,[d,a,w])=>v+w*(.25+Math.max(0,Math.cos((az-a)*Math.PI/180)))*Math.exp(-d/5),0)
 return Math.min(.7,gain/r.fixtures*height)*(cloud ? .35 : 1)
}
function stepAir(ppm,count,volume,ach){
 const k=ach/60
 return ppm+(count*300/volume-k*(ppm-420))*(-Math.expm1(-k))/k
}
function day(policy){
 const history=new Map()
 const totals=Array.from({length:lengthMinutes+1},()=>({watts:0,scheduled:0,people:0,unknown:0,returned:0,peak:0,kept:0}))
 const full=rooms.reduce((n,r)=>n+r.fixtures*30,0)
 for(const r of rooms){
  let co2=510,baseCO2=510,empty=0,ever=false,returned=false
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
   const daylight=solar(r,t,policy.cloud)
   const output=!policy.smart||lost?100:people===0?(reserved?30:0):Math.max(15,85-Math.round(daylight*100))
   const watts=r.fixtures*30*output/100
   const ach=!policy.vent ? .5:lost||co2>=920?6:people?3:.5
   const state={t,people,lost,returned,reserved,output,watts,ach,daylight,co2,baseCO2}
   series.push(state)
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
 return {history,totals,full,base,calendar,energy,saved:base-energy}
}
function economics(saved,cost,price,days,service,rate){
 const gross=saved*days*price,net=gross-service
 const cash=[-cost]
 for(let y=1;y<=5;y++)cash.push(cash[y-1]+net/(1+rate/100)**y)
 return {gross,net,cash,npv:cash[5],payback:net>0?cost/net:null}
}
