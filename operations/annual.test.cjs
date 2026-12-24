'use strict'
const assert=require('node:assert/strict')
const vm=require('node:vm'),fs=require('node:fs')
const source=['geometry.js','model.js','environment.js','energy.js','season-data.js','annual.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8')).join('\n')
const {day,defaults,energyLedger,economics,seasonData,recordedYear,addYearDay,emptyYear,isWeekday,yearElectricity,breakEven}=vm.runInNewContext(source+'\n;({day,defaults,energyLedger,economics,seasonData,recordedYear,addYearDay,emptyYear,isWeekday,yearElectricity,breakEven})')
const close=(a,b,limit)=>assert(Math.abs(a-b)<limit,a+' is not within '+limit+' of '+b)

// The savings tab reads the shipped year. Its totals must be the ones in the README.
const year=recordedYear(seasonData.records),shown=yearElectricity(year,3,3.5)
assert.equal(shown.days,261)
close(shown.used,27400.23,.02)
close(shown.reference,30082.57,.02)
assert.equal((100*shown.saved/shown.reference).toFixed(1),'8.9')

// A replayed day gives the same thermal totals as the shipped row.
const rows=seasonData.records.filter(isWeekday)
for(const row of [rows[3],rows[95],rows[140],rows[200]]){
 const one=emptyYear(),shipped=recordedYear([row])
 addYearDay(one,row,defaults(),'schedule')
 for(const side of ['active','reference'])for(const k of ['lights','heat','cool'])close(one[side][k],shipped[side][k],.01)
}

// Only the thermal part depends on the efficiency.
const better=yearElectricity(year,6,7)
close(better.used,year.active.lights+(shown.used-year.active.lights)/2,1e-6)
assert(better.used<shown.used)

// At the break-even saving the five-year value is zero, and it grows with every extra kWh.
const need=breakEven(1500000,160,80000,5)
assert.equal(Math.round(need),2665)
close(economics(need/261,1500000,160,261,80000,5).npv,0,1e-3)
assert(economics((need+1)/261,1500000,160,261,80000,5).npv>0)
assert.equal(breakEven(1500000,0,80000,5),Infinity)

// One mild day times 250 overstates this year, which is why the record comes first.
const mild=energyLedger(day(defaults())).daily,repeated=250*(mild.reference.total-mild.active.total)
assert.equal(Math.round(repeated),4410)
assert(repeated>1.6*shown.saved)
console.log('Passed yearly totals, replayed days, efficiency and break-even checks')
