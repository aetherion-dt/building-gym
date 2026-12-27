'use strict'
// Use the same scored intervals as the Aalborg occupancy study.
// A switch signal is neither a watt reading nor evidence of avoidable energy.
function review(rows,delay) {
 if(![5,10,15,20,30].includes(delay))throw RangeError('Unsupported delay')
 const rooms={}
 for(const row of rows){
  const {room,date,minute,label,scores}=row
  const r=rooms[room]??={samples:0,missing:0,on:0,occupied:0,quiet:0,after:0,active:0,streak:0}
  const lamp=scores.lamp
  if(r.date!==date||r.minute+5!==minute)r.streak=0
  r.date=date;r.minute=minute;r.samples++
  if(![label,lamp,scores.active].every(x=>x===0||x===1)){r.streak=0;r.missing++;continue}
  if(lamp!==1){r.streak=0;continue}
  r.on++
  if(label){r.streak=0;r.occupied++;continue}
  r.quiet++
  if(r.streak>=delay){
   r.after++
   if(scores.active===1)r.active++
  }
  r.streak+=5
 }
 return Object.fromEntries(Object.entries(rooms).map(([key,{date,minute,streak,...r}])=>[key,r]))
}
if(require.main===module){
 const fs=require('node:fs')
 const dk=JSON.parse(fs.readFileSync(process.argv[2],'utf8')).periods.find(p=>p.name==='Aalborg')
 if(dk?.step!==5)throw Error('Expected five-minute records')
 const result=Object.fromEntries([5,10,15,20,30].map(t=>[t,review(dk.rows,t)]))
 console.log('// Derived five-minute bins, Melgaard et al., https://doi.org/10.5281/zenodo.10673763 (CC BY 4.0, https://creativecommons.org/licenses/by/4.0/)')
 console.log('const observedLights='+JSON.stringify(result))
}
module.exports={review}
