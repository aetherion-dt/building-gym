'use strict'
// The campus uses synthetic zones. Geometry is illustrative, one zone per
// facade cell and one selectable position per simulated light in the floor view.
const Estate=(()=>{
 const buildings=[['A',20,-93,-22],['B',32,-2,18],['C',48,91,-4]]
 const story=3.65
 function floorLayout(zone){
  const z=Number(zone.id.slice(-2))-1
  if(!Number.isInteger(z)||z<0||z>17)throw new RangeError('Zone')
  const x=(Math.floor(z/3)-2.5)*9,y=(1-z%3)*9
  const lamps=[]
  const columns=zone.count===9?3:4
  for(let i=0;i<zone.count;i++){
   const extra=i===12
   const failed=zone.failed.includes(i+1)
   const value=failed?60:zone.level
   const u=extra?0:((i%columns+.5)/columns-.5)*8
   const v=extra?-3.12:(1-Math.floor(i/columns))*2.17+(zone.count===13?.52:0)
   lamps.push({x:x+u,y:y+v,failed,value,index:i+1,watts:value*.3})
  }
  return {x,y,id:zone.id,lamps}
 }
 function summarize(blocks){
  const floors=new Map()
  for(const r of blocks){
   const id=r.id.slice(0,4)
   if(!floors.has(id))floors.set(id,{id,rows:[],power:0,base:0,failed:0,lost:0,people:0})
   const f=floors.get(id)
   f.rows.push(r)
   f.power+=r.after;f.base+=r.before
   f.failed+=r.failed.length
   if(r.people==null)f.lost++
   else f.people+=r.people
  }
  return floors
 }
 function shift(building,floor,number){
  const record=buildings.find(b=>b[0]===building)
  if(!record||!Number.isInteger(floor)||!Number.isInteger(number))throw new RangeError('Level')
  return [building,String(Math.max(1,Math.min(record[1],floor))).padStart(2,'0'),String(Math.max(1,Math.min(18,number))).padStart(2,'0')].join('-')
 }
 function history(input,simulate,restored){
  const day=[]
  for(let hour=0;hour<24;hour++){
   const s=simulate({...input,kind:'all',building:'all',hour,restored})
   day.push({...s,hour,floors:summarize(s.rows),index:new Map(s.rows.map(r=>[r.id,r]))})
  }
  return day
 }
 return {buildings,story,floorLayout,summarize,shift,history}
})()
if(typeof module!=='undefined')module.exports=Estate
