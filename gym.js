'use strict'
function evaluate(seed=42, climate='summer', capacity=6, days=7, sensor='online', temperature='online') {
  if (!Number.isInteger(seed) || seed<0 || seed>4294967295 ||
      !['summer','winter'].includes(climate) || !Number.isFinite(capacity) ||
      capacity<0 || capacity>20 || !Number.isInteger(days) || days<1 || days>365)
    throw Error('Expected uint32 seed, summer|winter, 0–20 kW, 1–365 days')
  if(![sensor,temperature].every(mode=>['online','early','morning','offline'].includes(mode))) throw Error('Expected online|early|morning|offline')
  let state=seed
  function random(){
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return state/4294967296
  }
  const lost=(mode,h)=>mode==='offline' || (mode==='early' && h>=5 && h<7) || (mode==='morning' && h>=5 && h<11)
  const inputs=[]
  for(let day=0;day<days;day++){
    const start=8+Math.floor(random()*3), end=17+Math.floor(random()*3)
    const shift=random()*4-2
    for(let h=0;h<24;h++){
      const outdoor=(climate==='summer'?31:1)+shift+6*Math.cos((h-15)*Math.PI/12)+random()-0.5
      const occupied=day%7<5 && h>=start && h<end
      const missing=lost(sensor,h)
      inputs.push({outdoor,occupied,reading:missing?null:occupied,tempMissing:lost(temperature,h)})
    }
  }
  function command(observed,reading,setback){
    if(observed===null || capacity===0) return 0
    const [lo,hi]=setback && reading===false?[16,29]:[21,23]
    const demand=3*(Math.min(hi,Math.max(lo,observed))-observed)
    return Math.max(-capacity,Math.min(capacity,demand))
  }
  function run(setback){
    let temp=22, kWh=0, discomfort=0
    const trace=inputs.map(({outdoor,occupied,reading,tempMissing})=>{
      const passive=temp+(0.2*(outdoor-temp)+(occupied?0.8:0))/3
      const observed=tempMissing?null:passive
      const heat=command(observed,reading,setback)
      temp=passive+heat/3
      kWh+=Math.abs(heat)/3
      if(occupied && (temp<20 || temp>24)) discomfort++
      return {temp,heat,observed}
    })
    return {kWh,discomfort,trace}
  }
  return {seed,climate,capacity,days,sensor,temperature,tempMissingHours:inputs.filter(i=>i.tempMissing).length,missingHours:inputs.filter(i=>i.reading===null).length,inputs,baseline:run(false),occupancy:run(true)}
}
if(typeof module!=='undefined'){
  module.exports=evaluate
  if(require.main===module){
    try{
      const args=process.argv.slice(2)
      const full=args.at(-1)==='--trace'
      if(full) args.pop()
      if(args.length>6 || args.some(x=>!x.trim())) throw Error('Invalid arguments')
      const result=evaluate(...args.map((x,i)=>i===1 || i>=4?x:Number(x)))
      console.log(JSON.stringify(result,full?null:['seed','climate','capacity','days','sensor','temperature','tempMissingHours','missingHours','baseline','occupancy','kWh','discomfort'],2))
    }catch(error){ console.error(error.message); process.exitCode=1 }
  }
}
