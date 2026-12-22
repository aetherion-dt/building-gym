'use strict'
// Each office has four calendar weeks. A shorter record means missing
// measurements or fewer than five usable same-weekday comparisons.
function officeReview(archive,week,percent){
 if(!Number.isInteger(week)||week<0||week>3||![15,25,40].includes(percent))throw RangeError()
 return archive.rows.map((row,i)=>{
  const days=row.slice(week*7,week*7+7).map(([n,kwh,day,reference,dayRef,mad],d)=>{
   const date=new Date(Date.parse(archive.start)+(week*7+d)*86400000).toISOString().slice(5,10)
   if(!(reference>0&&dayRef>0&&n>=5))return {date,n,missing:kwh===0,valid:false}
   const gap=kwh-reference
   const limit=Math.max(reference*percent/100,3*mad)
   return {date,n,kwh,day,reference,dayRef,mad,gap,limit,valid:true,flag:gap>limit+1e-8}
  })
  const valid=days.filter(d=>d.valid)
  const flagged=valid.filter(d=>d.flag)
  const high=flagged.reduce((sum,d)=>sum+d.gap,0)
  const ratio=high/Math.max(.01,flagged.reduce((sum,d)=>sum+d.reference,0))
  const broad=flagged.filter(d=>d.day>d.dayRef*(1+percent/100)).length
  const type=valid.length<5?'gap':flagged.length<2?'watch':broad*2>=flagged.length?'both':'night'
  const focus=days.indexOf((flagged.length?flagged:valid).reduce((best,d)=>!best||d.gap>best.gap?d:best,null))
  return {id:'O–'+String(i+1).padStart(3,'0'),days,count:flagged.length,high,ratio,type,
          focus:Math.max(0,focus),valid:valid.length,broad}
 })
}

function faultReview(simulator){
 const timeline=new Map()
 for(let hour=0;hour<24;hour++){
  const {rows}=simulator({hour})
  for(const r of rows){
   if(!r.failed.length&&r.people!==null)continue
   if(!timeline.has(r.id))timeline.set(r.id,[])
   const target=r.level*.3*r.count
   // Offline luminaires remain at 60%. Occupancy loss keeps the full-output
   // fallback in force. No energy credit is assigned when counts are absent.
   const watts=r.people===null?null:r.after-target
   timeline.get(r.id).push({hour,people:r.people,actual:r.after,target,watts})
  }
 }
 return simulator().rows.filter(r=>timeline.has(r.id)).map(r=>{
  const hours=timeline.get(r.id)
  const unknown=hours.filter(h=>h.people===null).length
  const low=hours.filter(h=>h.people&&h.watts<-.01)
  const excess=hours.filter(h=>h.watts>.01)
  const extra=excess.reduce((sum,h)=>sum+h.watts,0)
  const deficit=low.reduce((sum,h)=>sum-h.watts,0)
  const type=low.length?'low':unknown?'lost':'high'
  const priority=low.length?0:unknown?1:2
  const pick=low.length?low:unknown?hours:excess
  const focus=pick.reduce((a,h)=>Math.abs(h.watts)>Math.abs(a.watts)?h:a,pick[0])?.hour??0
  return {...r,hours,unknown,low:low.length,extra,deficit,type,priority,focus}
 }).sort((a,b)=>a.priority-b.priority||b.low-a.low||b.unknown-a.unknown||
          b.count-a.count||b.extra-a.extra||a.id.localeCompare(b.id))
}
if(typeof module!=='undefined')module.exports={officeReview,faultReview}
