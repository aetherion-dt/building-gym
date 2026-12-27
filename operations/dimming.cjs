'use strict'
// A dimming request only uses the instrument history before a five-minute bin.
// If a signal is unavailable at its boundary, suppress the request immediately.
function request(state,room,date,minute,signal,delay,guard){
 if(![5,10,15,20,30].includes(delay))throw RangeError('Invalid delay')
 const last=state.get(room)
 const valid=signal&&[0,1].includes(signal.motion)&&Number.isFinite(signal.rise)
 const streak=last?.date===date&&last.minute+5===minute?last.streak:0
 const hold=!valid||signal.motion===1||guard&&signal.rise>=25
 state.set(room,{date,minute,streak:hold?0:streak+5})
 return !hold&&streak>=delay
}
function replay(rows,delay,guard,observed){
 const state=new Map()
 const r={scored:0,unscored:0,on:0,occupied:0,misses:0,vacant:0}
 for(const {room,date,minute,signal,lamp,reference} of rows){
  const dim=request(state,room,date,minute,signal,delay,guard)
  if(![0,1].includes(reference)||!signal||![0,1].includes(lamp)){r.unscored++;continue}
  r.scored++
  if(observed&&!lamp)continue
  r.on++
  if(reference)r.occupied++
  if(!dim)continue
  if(reference)r.misses++
  else r.vacant++
 }
 return r
}
// Choose the largest vacant exposure with no occupied overlaps in prior records.
// Insufficient or unsafe candidates default to maintaining the original output.
function plan(rows,observed){
 if(new Set(rows.map(r=>r.date)).size<10)return null
 let best=null
 for(const delay of [30,20,15,10,5]){
  const r=replay(rows,delay,true,observed)
  if(r.occupied>=100&&!r.misses&&r.vacant>(best?.vacant??0))best={delay,vacant:r.vacant}
 }
 return best?.delay??null
}
function compile(rows){
 const out={}
 for(const observed of [false,true]){
  const mode=observed?'observed':'scheduled'
  const group=out[mode]={}
  for(const room of [...'ABCDEF','Aalborg']){
   const series=rows.filter(r=>room==='Aalborg'||r.room===room)
   const prior=series.filter(r=>r.date<'2023-10-01'),test=series.filter(r=>r.date>='2023-10-01')
   const policy=group[room]={delay:plan(prior,observed)}
   for(const delay of [5,10,15,20,30])policy[delay]=[false,true].map(g=>replay(test,delay,g,observed))
  }
 }
 return out
}
if(require.main===module){
 const rows=JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8'))
 console.log('// Dimming scenarios derived from Melgaard et al. (10.5281/zenodo.10673763), CC BY 4.0 https://creativecommons.org/licenses/by/4.0/')
 console.log('const lightingTrials='+JSON.stringify(compile(rows)))
}
module.exports={request,replay,plan,compile}
