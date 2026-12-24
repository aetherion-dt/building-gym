const assert=require('node:assert/strict')
const campus=require('./fleet')
const r=campus()
assert.deepEqual(r,campus())
assert.equal(r.rows.length,1800)
assert.equal(r.total,20000)
assert.equal(r.faults,88)
assert.equal(r.unknown,63)
assert.equal(r.next,238.1931)
assert.equal(new Set(r.rows.map(x=>x.id)).size,1800)
assert.equal(campus({kind:'meeting'}).rows.length,600)
assert(campus({cloud:true}).next>r.next)
assert(campus({policy:'presence'}).next>r.next)
assert.equal(campus({missing:false}).unknown,0)
assert.throws(()=>campus({hour:24}))
for(const [building,n] of Object.entries({A:20,B:32,C:48})){
 const result=campus({building})
 assert.equal(result.total,n*200)
 for(const row of result.rows){
  if(row.people===null)assert.equal(row.level,100)
  if(row.people===0)assert.equal(row.level,0)
  assert(Math.abs(row.after-((row.count-row.failed.length)*row.level+60*row.failed.length)*.3)<1e-8)
 }
}
const times=Array.from({length:100},(_,i)=>{
 const start=performance.now()
 const x=campus({hour:i%24})
 assert.equal(x.total,20000)
 return performance.now()-start
}).sort((a,b)=>a-b)
console.log('100 runs ms',times[49],times[94])

// The list starts where people sit in too little light, then unknown zones, then lights that burn for nothing.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
function load(lang){
 const context={URLSearchParams,location:{search:'?lang='+lang},document:{documentElement:{lang:'ko'}},matchMedia:()=>({matches:false})}
 context.window=context
 vm.createContext(context)
 for(const file of ['../floor.js','fleet.js','fleet-view.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context)
 return context.Fleet
}
for(const lang of ['ko','en','ja']){
 const Fleet=load(lang)
 for(let hour=0;hour<24;hour++){
  const {rows,faults,unknown}=campus({hour}),listed=Fleet.order(rows.filter(r=>Fleet.urgency(r)<3))
  assert.equal(listed.length,rows.filter(r=>r.failed.length||r.people===null).length)
  assert(listed.length<=faults+unknown)
  listed.forEach((r,i)=>{
   const kind=Fleet.urgency(r)
   if(i)assert(kind>=Fleet.urgency(listed[i-1]))
   // The stated reason carries the model's own figures.
   const said=[...Fleet.reason(r).matchAll(/\d+/g)].map(m=>+m[0]).sort((a,b)=>a-b)
   assert.deepEqual(said,(kind===1?[r.count]:r.level===60?[1,60]:[1,60,r.level]).sort((a,b)=>a-b),Fleet.reason(r))
   if(kind===0)assert(r.people>0&&r.level>60)
   if(kind===1)assert.equal(r.level,100)
  })
 }
 // Printed totals: whole numbers, and each percentage follows from them.
 const week=Fleet.day({kind:'all',cloud:false,missing:true}),kwh=(building,policy,k)=>Math.round(Fleet.total(week[policy][building],k))
 assert.deepEqual([kwh('all','smart',0),kwh('all','smart',1),kwh('all','presence',1)],[8998,3518,5117])
 assert.deepEqual([week.smart.all[14][0],week.smart.all[14][1]].map(Math.round),[599,238])
 for(const [policy,share] of [['smart','−61%'],['presence','−43%']])assert.equal(Fleet.less(Fleet.total(week[policy].all,1),Fleet.total(week[policy].all,0)),share)
 for(const k of [0,1])assert(Math.abs(Fleet.total(week.smart.all,k)-['A','B','C'].reduce((sum,b)=>sum+Fleet.total(week.smart[b],k),0))<1e-6)
}
const page=fs.readFileSync(path.join(__dirname,'fleet.html'),'utf8'),script=page.split('<script>')[1]
for(const [,id] of script.matchAll(/\$\('(\w+)'\)/g))assert(['hour','mark'].includes(id)||page.includes('id="'+id+'"'),id)
assert.equal(page.split('data-en="').length,page.split('data-ja="').length)
// The end of a reason names the output, so it is never cut off, and the list comes first in the document on a narrow screen.
const css=fs.readFileSync(path.join(__dirname,'fleet.css'),'utf8')
assert(!/#list[^{}]*\{[^}]*(ellipsis|nowrap)/.test(css));assert(!/#audit[^{}]*\{[^}]*order:/.test(css));assert(script.includes("layout.prepend($('audit'))"))
assert(script.includes("sessionStorage.setItem('fleet-checked'"))
console.log('Check order, reasons and printed totals passed')
