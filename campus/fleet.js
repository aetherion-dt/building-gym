'use strict'
function campus({building='all',kind='all',hour=14,cloud=false,policy='smart',missing=true,restored=new Set(),zone=null}={}){
 if(!['all','A','B','C'].includes(building)||!['all','office','meeting'].includes(kind)||!['smart','presence'].includes(policy)||!Number.isInteger(hour)||hour<0||hour>23)throw RangeError('조건을 확인하세요')
 const rows=[]
 let total=0,base=0,next=0,faults=0,unknown=0
 for(const [b,n,offset] of [['A',20,0],['B',32,20],['C',48,52]]){
  if(building!=='all'&&building!==b)continue
  for(let f=1;f<=n;f++)for(let z=1;z<=18;z++){
   const meeting=z>12
   if(kind!=='all'&&meeting!==(kind==='meeting'))continue
   const count=meeting?9:z<=2?13:12
   const seed=(offset+f)*181+z*37
   const people=hour>=8&&hour<20&&(seed+hour*13)%101<(meeting?42:76)?1+(seed+hour)% (meeting?6:10):0
   const id=b+'-'+String(f).padStart(2,'0')+'-'+String(z).padStart(2,'0')
   if(zone!==null&&id!==zone)continue
   const repaired=restored.has(id)
   const lost=!repaired&&missing&&seed%29===0
   const sun=Math.round(Math.max(0,Math.sin((hour-6)*Math.PI/12))*[65,28,5][(z-1)%3]*(cloud?.35:1))
   const scheduled=hour>=7&&hour<22?100:0
   const level=lost?100:!people?0:policy==='presence'?100:Math.max(15,85-sun)
   let before=0,after=0
   const failed=[]
   for(let j=1;j<=count;j++){
    const offline=!repaired&&(seed*19+j*31)%233===0
    if(offline)failed.push(j)
    before+=offline?60:scheduled
    after+=offline?60:level
   }
   total+=count;base+=before;next+=after;faults+=failed.length
   if(lost)unknown++
   rows.push({id,b,f,meeting,count,people:lost?null:people,sun,level,failed,before:before*.3,after:after*.3})
  }
 }
 return {rows,total,base:base*.0003,next:next*.0003,faults,unknown}
}
if(typeof module!=='undefined')module.exports=campus

// Each entry holds watts for one hour with the same schedule and occupancy.
// Integrating these paired scenarios yields a full day, regardless of the hour selected.
campus.compareRepair=function(id,options={}){
 const location=/^([ABC])-\d{2}-\d{2}$/.exec(id)
 if(!location)throw RangeError('Zone')
 const settings={...options,zone:id,building:location[1],kind:'all'}
 const before=new Set(),after=new Set([id])
 const hours=Array.from({length:24},(_,hour)=>{
  const value=restored=>campus({...settings,hour,restored}).rows[0]?.after
  const a=value(before),b=value(after)
  if(!Number.isFinite(a)||!Number.isFinite(b))throw RangeError('Zone')
  return {before:a,after:b,change:b-a}
 })
 const kWh=hours.reduce((sum,h)=>sum+h.change,0)/1000
 return {hours,kWh}
}
