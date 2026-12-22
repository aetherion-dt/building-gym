// node simulate-year.cjs prepared.json > season-data.js
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const src=['geometry.js','model.js'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n')
const {defaults,observedDay,day,energyLedger}=new Function(src+'\nreturn {defaults,observedDay,day,energyLedger}')()
const {observations,meters}=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
assert.equal(observations.length,365)
const records=observations.map((row,index)=>{
 const forecast=observedDay(row)
 assert.equal(forecast.day,new Date(Date.UTC(2025,0,index+1)).toISOString().slice(0,10))
 const run=day({...defaults(),forecast}),report=energyLedger(run)
 const {active:a,reference:b}=report.daily
 assert.ok(Math.abs(a.lights-run.energy)<1e-7&&Math.abs(b.lights-run.calendar)<1e-7)
 // Wh, rounded once per component and day.
 const values=[a.lights,a.heat,a.cool,b.lights,b.heat,b.cool].map(x=>Math.round(x*1000))
 assert.ok(values.every(x=>Number.isInteger(x)&&x>=0))
 return [...row,values]
})
for(const trial of meters){
 assert.ok(trial.length>200)
 trial.forEach(([stamp,actual,predicted,base],i)=>{
  assert.ok(!i||stamp>trial[i-1][0])
  assert.ok(actual>0&&predicted>0&&base>0)
 })
}
console.log('// Tallinn-Harku and TalTech. Attribution, coverage and assumptions in SOURCES.md.')
console.log('const seasonData='+JSON.stringify({records,meters}).replaceAll('],["202','],\n["202').replaceAll(']],[17',']],\n[17'))
