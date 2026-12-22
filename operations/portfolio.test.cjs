const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {officeReview,faultReview}=require('./portfolio.js')
const campus=require('../campus/fleet.js')
const source=fs.readFileSync(path.join(__dirname,'office-data.js'),'utf8')
const archive=JSON.parse(source.split('const officeArchive = ')[1])
assert.equal(archive.rows.length,296)
for(const [week,expected] of [[0,16],[1,29],[2,26],[3,19]]){
 const count=pct=>officeReview(archive,week,pct).filter(r=>['night','both'].includes(r.type)).length
 assert.equal(count(25),expected)
 assert.ok(count(15)>=count(25)&&count(25)>=count(40))
}
const data=officeReview(archive,0,25)
assert.equal(data.filter(r=>r.type==='gap').length,26)
const highest=data.filter(r=>['night','both'].includes(r.type)).sort((a,b)=>b.high-a.high)[0]
assert.equal(highest.id,'O–200')
assert.equal(highest.high.toFixed(2),'14980.71')
assert.deepEqual(highest.days.map(d=>d.date),['09-04','09-05','09-06','09-07','09-08','09-09','09-10'])
const normal=[5,125,100,100,100,2],spike=[5,126,100,100,100,2]
const check=rows=>officeReview({start:archive.start,rows:[rows]},0,25)[0]
assert.equal(check([normal,normal,normal,spike,spike]).type,'night')
assert.equal(check([normal,normal,spike,spike,[4,1]]).type,'gap')
assert.equal(check([normal,normal,normal,spike,[6,130,100,100,100,10]]).type,'watch')
assert.throws(()=>officeReview(archive,-1,25),RangeError)
assert.throws(()=>officeReview(archive,1,0),RangeError)
const faults=faultReview(campus)
assert.equal(new Set(faults.map(r=>r.id)).size,151)
assert.deepEqual(['low','lost','high'].map(type=>faults.filter(r=>r.type===type).length),[86,63,2])
assert.equal(faults[0].id,'A-15-12')
for(const [i,r] of faults.entries()){
 assert.equal(r.hours.length,24)
 assert.ok(!i||faults[i-1].priority<=r.priority)
 assert.ok(!r.unknown||(r.extra===0&&r.hours.every(h=>h.watts===null)))
 assert.ok(!r.low||(r.hours[r.focus].people>0&&r.hours[r.focus].watts<0))
}
console.log('Passed reference, coverage, variability, repetition and lighting priority checks')
