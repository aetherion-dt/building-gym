// Runs the page's own script against a stub document, so the numbers on screen are what is checked.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const html=fs.readFileSync(path.join(__dirname,'twin.html'),'utf8')
const script=html.split('<script>\n')[1].split('</script>')[0]
const {studyInputs,combinedLoad}=require('./daylight-study.js')
const pairedLoad=require('./paired-load.js')
function page(){
 const elements={}
 const stub=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?[][Symbol.iterator].bind([]):t[k]??(t[k]=k==='children'?Array.from({length:24},stub):k==='length'?0:stub()),set:(t,k,v)=>{t[k]=v;return true},apply:()=>stub()})
 const select=id=>{
  const body=html.split(`<select id="${id}"`)[1]?.split('</select>')[0]
  return body&&[...body.matchAll(/<option value="([^"]*)"([^>]*)>/g)]
 }
 const element=id=>elements[id]??=(()=>{
  const e=stub(),options=select(id),input=html.match(new RegExp(`<input[^>]*id="${id}"[^>]*>`))?.[0]
  if(options?.length)e.value=(options.find(o=>o[2].includes('selected'))??options[0])[1]
  if(input){e.value=input.match(/value="([^"]*)"/)?.[1]??'';e.valueAsNumber=+e.value;e.checked=/ checked/.test(input)}
  return e
 })()
 const document={getElementById:element,querySelector:stub,querySelectorAll:()=>[],createElement:stub,documentElement:{lang:'ko',dataset:{}}}
 const context={document,location:{search:''},innerWidth:1440,keepView(){},addEventListener(){},requestAnimationFrame:()=>1,cancelAnimationFrame(){},setInterval,clearInterval,URLSearchParams,MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}}}
 context.window=context.parent=context
 context.attachOrbit=()=>({reset(){},enable(){},read:()=>({}),bar:stub()})
 vm.runInNewContext(script+';globalThis.page={fixtureAt,luxText,all,levels,lookup,choose,renew,outputAt,solar,fixtureDaylight,beamAt,daylightOutput,duty,impact:()=>lastImpact}',context)
 return {...context.page,set(values){for(const [id,v] of Object.entries(values))element(id)[typeof v==='boolean'?'checked':'value']=v;context.page.renew()},text:id=>element(id).textContent}
}
const total=(p,k)=>p.impact()[0].reduce((s,pair)=>s+pair[k],0)

test('the daily figure of a room matches the savings map',()=>{
 const p=page(),room=p.lookup.get(45)
 for(const sky of ['patch','clear']){
  p.set({sky})
  const hours=Array.from({length:24},(_,h)=>({h,on:p.duty(h),temp:12}))
  const map=combinedLoad(studyInputs([room],{hours,light:p.solar,output:p.daylightOutput},pairedLoad))
  assert.ok(Math.abs(total(p,0)-map.lights.base)<1e-9,sky+' before')
  assert.ok(Math.abs(total(p,1)-map.lights.active)<1e-9,sky+' after')
 }
 assert.equal(p.impact()[3],10,'lit during the ten-hour shift only')
})
test('vacant rooms switch off after hours while an occupied room stays lit',()=>{
 const p=page()
 p.set({hour:'22',presence:'on'})
 const lit=p.all.filter(r=>p.outputAt(r,22,true).some(Boolean))
 assert.deepEqual(Array.from(lit,r=>r.id),[45])
 p.set({hour:'14',presence:'off'})
 assert.ok(p.outputAt(p.lookup.get(45),14,true).every(v=>v===10),'low level during the shift')
})
test('an unknown sensor holds the light all day instead of counting as vacant',()=>{
 const p=page()
 p.set({presence:'lost'})
 assert.ok(p.impact()[0].every(pair=>Math.abs(pair[1]-84*.03*.8)<1e-9))
})
test('one preset changes one room, not the colour of the building',()=>{
 assert.doesNotMatch(script,/data-power[^\n]*\$\('temp'\)/)
})

test('room lens uses model ray distances and the same dimming samples',()=>{
 const p=page(),room=p.lookup.get(45)
 p.set({sky:'patch',hour:14,harvest:true,presence:'on'})
 for(const r of p.all){
  assert.equal(r.rays.length,r.pts.length)
  assert.ok(r.pts.length)
 }
 const d=room.rays.map(ray=>Math.min(...ray.map(v=>v[0])))
 const near=d.indexOf(Math.min(...d)),far=d.indexOf(Math.max(...d))
 const lux=p.solar(room,14),power=p.outputAt(room,14,true)
 assert.deepEqual([near+1,lux[near],power[near]],[42,127,62])
 assert.deepEqual([far+1,lux[far],power[far]],[46,8,82])
 assert.ok(p.solar(room,0).every(x=>x===0))
})

test('windows project onto one wall, with overlaps merged and boundaries clipped',async()=>{
 const {partitions}=await import('./space.js')
 const r={p:[[0,0],[5,0],[5,3],[0,3],[0,0]]}
 const panes=partitions(r,[[[-1,0],[1,0]],[[.9,0],[2,0]],[[3,0],[3.5,0]],[[4,0],[8,0]],[[0,5],[2,5]]])
 assert.equal(panes.length,4)
 assert.deepEqual(panes[0].panes,[[0,2],[3,3.5],[4,5]])
 assert.equal(panes.flatMap(w=>w.panes).length,3)
 assert.equal(panes[0].normal[1],-1)
 const reverse=partitions({p:r.p.toReversed()},[]).find(w=>w.a[1]===w.b[1]&&w.a[1]===0)
 assert.equal(reverse.normal[1],-1)
})

test('each IFC level supplies a valid cutaway and dimming inputs at every fixture',async()=>{
 const {partitions}=await import('./space.js')
 const p=page()
 assert.equal(p.all.length,115)
 assert.equal(p.all.reduce((s,r)=>s+r.pts.length,0),399)
 for(const r of p.all){
  const walls=partitions(r,p.levels[r.f].win)
  assert.ok(walls.length>=3)
  assert.equal(r.pts.length,r.rays.length)
  for(const w of walls){
   assert.ok(Math.abs(1-Math.hypot(...w.normal))<1e-8)
   let edge=-1
   for(const [from,to] of w.panes){
    assert.ok(from>=0&&from>edge&&to<=w.length&&to>from)
    edge=to
   }
  }
  for(const h of [0,6,12,15,18,23]){
   const lux=p.solar(r,h)
   assert.equal(lux.length,r.pts.length)
   assert.ok(lux.every(v=>Number.isFinite(v)&&v>=0))
   const fixed=p.outputAt(r,h,false,false,'on'),smart=p.outputAt(r,h,true,false,'on')
   for(const [i,v] of smart.entries())assert.ok(v>=10&&v<=fixed[i])
  }
 }
})

test('R52 daylight, lamp output and room watts respond to bearing and blinds',()=>{
 const p=page(),r=p.lookup.get(52)
 for(const [facing,blind,lux,output,w] of [['180','.45',1286,10,103.2],['270','1',4463,10,60.9],['0','.12',109,65,165]]){
  p.set({facing,blind,sky:'clear',season:'172',hour:15})
  const power=p.outputAt(r,15,true,false,'on')
  assert.deepEqual([p.solar(r,15)[0],power[0],Number((power.reduce((a,b)=>a+b,0)*.3).toFixed(1))],[lux,output,w])
 }
})

test('R52 distinguishes direct light from diffuse daylight and night',()=>{
 const p=page(),room=p.lookup.get(52)
 p.set({hour:15,sky:'clear',season:'172',facing:'180',blind:'.45'})
 assert.deepEqual(Array.from(room.pts,(_,i)=>p.beamAt(room,15,i).lx),[877,387,156,121,43,38,21])
 assert.equal(p.beamAt(room,15,0).state,'shade')
 assert.equal(p.beamAt(p.lookup.get(45),15,0),null)
 p.set({facing:'0'})
 assert.equal(p.beamAt(room,15,0).state,'behind')
 assert.equal(p.beamAt(room,15,0).lx,0)
 assert.ok(p.solar(room,15)[0]>0)
 assert.equal(p.beamAt(room,0,0).state,'night')
 p.set({facing:'ifc',blind:'1',sky:'rain'})
 assert.equal(p.beamAt(room,15,0).state,'cloud')
 for(let h=0;h<24;h++)p.solar(room,h).forEach((total,i)=>assert.ok(p.beamAt(room,h,i).lx<=total))
})

test('daylight jump selects the earliest maximum for each light and skips dark rooms',()=>{
 const p=page()
 const dark=p.fixtureDaylight({...p.lookup.get(52),rays:[[]]},0)
 assert.equal(dark.peak,0)
 assert.equal(dark.hour,null)
 assert.equal(p.fixtureDaylight(p.lookup.get(52),-1),null)
 for(const facing of ['ifc','0','90','180','270'])for(const sky of ['clear','patch','rain']){
  p.set({facing,sky,season:'172',blind:'.45'})
  const room=p.lookup.get(52)
  room.pts.forEach((_,i)=>{
   const profile=p.fixtureDaylight(room,i)
   const readings=Array.from({length:24},(_,h)=>p.solar(room,h)[i])
   assert.deepEqual(Array.from(profile.values),readings)
   assert.equal(profile.hour,readings.indexOf(Math.max(...readings)))
   assert.equal(readings[profile.hour],profile.peak)
  })
 }
})

test('a projected lamp and its floor ring select the same sample; empty space keeps selection',()=>{
 const {fixtureAt,luxText}=page()
 const targets=[{i:0,u:9,v:8,a:20,b:48},{i:3,u:28,v:10,a:31,b:43}]
 assert.equal(fixtureAt(targets,28,11),3)
 assert.equal(fixtureAt(targets,32,44),3)
 assert.equal(fixtureAt(targets,21,48),0)
 assert.equal(fixtureAt(targets,150,96),null)
 assert.equal(fixtureAt([{i:1,u:null,v:null}],0,0),null)
 assert.equal(luxText(0),'0 lx')
 for(const missing of [null,undefined,NaN,-1])assert.equal(luxText(missing),'—')
})
