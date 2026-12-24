// Fits the six unknown building values of meter-check.js on the learning weeks.
// node fit_meter_check.cjs prints the constants. Later weeks are never read here.
'use strict'
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const {heatStep}=vm.runInNewContext(read('geometry.js')+'\n'+read('model.js')+'\n;({heatStep})')
const units=vm.runInNewContext(read('units.js')+'\nmeasuredUnits')
const {meterSites,meterRows,between,runningHours,simulateMeter}=require('./meter-check.js')
const limits={area:[20,3000],on:[0,120],off:[0,60],ach:[.3,6],set:[16,28],fan:[0,3]}
function fit(rows,running){
 const step={area:100,on:10,off:5,ach:.8,set:1,fan:.4}
 const score=q=>simulateMeter(rows,q,running,heatStep).reduce((s,r)=>s+(r.model-r.kw)**2,0)
 let q={area:300,on:20,off:5,ach:1,set:23,fan:.5},best=score(q)
 while(step.area>=1){
  let moved=false
  for(const k of Object.keys(limits))for(const sign of [1,-1]){
   const [low,high]=limits[k],trial={...q,[k]:Math.min(high,Math.max(low,q[k]+sign*step[k]))},value=score(trial)
   if(value<best-1e-9){best=value;q=trial;moved=true;break}
  }
  if(!moved)for(const k of Object.keys(step))step[k]*=.6
 }
 return Object.fromEntries(Object.entries(q).map(([k,v])=>[k,+v.toFixed(2)]))
}
if(require.main===module){
 for(const site of meterSites){
  const rows=between(meterRows(units[site.file][1].hours),site.learn)
  for(const mode of ['office','learned','log'])console.log(site.file,mode,JSON.stringify(fit(rows,runningHours(rows,mode))))
 }
}
module.exports={fit}
