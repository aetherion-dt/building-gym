'use strict'
// A year of electricity for one set of rules: every recorded weekday runs through
// the one-day model. Heating and cooling stay thermal here, so a new efficiency
// only divides the stored totals.
const yearRules=['conditioning','smart','release','vent']
const isWeekday=([start])=>![0,6].includes(new Date(start*1000).getUTCDay())
const emptyYear=()=>({days:0,active:{lights:0,heat:0,cool:0},reference:{lights:0,heat:0,cool:0}})

// The shipped records hold Wh for the default rules at COP 3 and 3.5.
function recordedYear(records){
 const sum=emptyYear()
 for(const row of records.filter(isWeekday)){
  sum.days++
  row[3].forEach((wh,i)=>{
   const side=i<3?sum.active:sum.reference
   side[['lights','heat','cool'][i%3]]+=wh/1000*[1,3,3.5][i%3]
  })
 }
 return sum
}
function addYearDay(sum,row,policy,reference){
 const ledger=energyLedger(day({...policy,forecast:observedDay(row)}),reference,1,1).daily
 sum.days++
 for(const side of ['active','reference'])for(const k of ['lights','heat','cool'])sum[side][k]+=ledger[side][k]
}
function yearElectricity(sum,heating,cooling){
 const total=x=>x.lights+x.heat/heating+x.cool/cooling
 const used=total(sum.active),reference=total(sum.reference)
 return {days:sum.days,used,reference,saved:reference-used}
}
// Yearly saving that pays the investment back within five discounted years.
function breakEven(cost,price,service,rate){
 let factor=0
 for(let y=1;y<=5;y++)factor+=1/(1+rate/100)**y
 return price>0?(cost/factor+service)/price:Infinity
}

const yearResults=new Map()
let yearJob=0
function yearFor(policy,reference,done,progress){
 const rules=Object.fromEntries(yearRules.map(k=>[k,policy[k]]))
 const key=JSON.stringify([rules,reference])
 const job=++yearJob
 if(!yearResults.has(key)&&reference==='schedule'&&yearRules.every(k=>policy[k]))yearResults.set(key,recordedYear(seasonData.records))
 if(yearResults.has(key))return done(yearResults.get(key))
 const rows=seasonData.records.filter(isWeekday),sum=emptyYear(),setting={...defaults(),...rules}
 progress(0)
 const step=()=>{
  if(job!==yearJob)return
  const until=performance.now()+30
  do addYearDay(sum,rows[sum.days],setting,reference)
  while(sum.days<rows.length&&performance.now()<until)
  if(sum.days<rows.length){progress(sum.days/rows.length);setTimeout(step)}
  else{yearResults.set(key,sum);done(sum)}
 }
 setTimeout(step)
}
