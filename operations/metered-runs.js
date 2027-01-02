'use strict'
// ROBOD v7, complete five-minute grid. Lux is independent of count and metering.
function meteredRuns(points){
 const runs=[]
 let run
 points.forEach(([energy,,count],i)=>{
  if(count!==0 || !Number.isFinite(energy) || energy<=0){run=null;return}
  if(!run || run.end!==i){
   run={start:i,end:i,wh:0}
   runs.push(run)
  }
  run.end++
  run.wh+=energy*1000
 })
 return runs.map(r=>({...r,minutes:(r.end-r.start)*5,watts:r.wh*12/(r.end-r.start)}))
}
if(typeof module!=='undefined')module.exports=meteredRuns
