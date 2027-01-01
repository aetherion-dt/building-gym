const test = require('node:test')
const assert = require('node:assert/strict')
const s = require('./study.js')
const data = require('./readings.js')

test('Every displayed point is an actual five-minute slot in one of the six offices', () => {
 assert.deepEqual(Object.keys(data),s.dates)
 for(const day of s.dates){
   assert.equal(data[day].length,144)
   for(let at=0;at<144;at++){
     assert.equal(s.parse(s.time(at)),at)
     for(const room of s.codes){
       const d=s.read(data,day,room,at)
       for(const k of ['setting','lux','solar','temp','co2','count','on'])assert.ok(Number.isFinite(d[k]))
       assert.ok(d.lux>=0&&[0,1].includes(d.on)&&d.setting>=0&&d.setting<=100)
       assert.ok(Number.isInteger(d.count)&&d.count>=0)
       const q=new URLSearchParams({at:s.time(at),day,room,range:'day'})
       assert.deepEqual(s.selection(q),{at,day,room,all:true})
     }
   }
 }
 for(const t of ['07:60','12:01','18:56','06:50','19:00','NaN'])assert.equal(s.parse(t),-1)
 assert.equal(s.read(data,s.dates[0],'B',144),null)
 assert.equal(s.read(data,s.dates[0],'X',20),null)
 assert.equal(s.selection(new URLSearchParams('at=07:63&room=constructor&day=invalid')).at,68)
})

test('Signal, setpoint and ceiling channels are independent in A, D and E', () => {
 const [summer,spring]=s.dates
 const read=(day,r,t)=>s.read(data,day,r,s.index(t))
 assert.deepEqual(s.span(data,summer,'A',68),{lo:68,hi:71,n:4})
 assert.deepEqual([1240,1300,1305].map(t=>{
   const {on,setting,lux}=read(summer,'A',t)
   return [on,setting,Math.round(lux)]
 }),[[1,0,104],[1,99.5,104],[1,99.5,488]])
 assert.deepEqual([1320,1325,1330].map(t=>{
   const {on,setting,count}=read(spring,'D',t)
   return [on,setting,count]
 }),[[1,100,4],[0,100,4],[1,100,4]])
 assert.deepEqual(s.span(data,summer,'E',78),{lo:66,hi:93,n:28})
 assert.equal(s.span(data,summer,'E',94),null)
})

test('West irradiance is one building-level series and does not imply lamp wattage',()=>{
 const day=s.dates[0]
 const at=(i)=>s.read(data,day,'B',i)
 for(let i=0;i<144;i++){
   assert.equal(at(i).setting,0)
   assert.equal(at(i).on,0)
   assert.equal(at(i).solar,s.read(data,day,'F',i).solar)
 }
 assert.deepEqual([1725,1730].map(t=>{
   const {solar,lux}=at(s.index(t))
   return [Math.round(solar),Math.round(lux)]
 }),[[546,924],[351,325]])
})

test('Window and door dimensions remain inside each simplified wall',()=>{
 for(const {w,d,west,north,door,panel}of Object.values(s.rooms)){
   const length=door[0]==='s'?w:d
   assert.ok(door[1]+1.07<=length+1e-6&&panel<length)
   for(const [list,len]of [[west,d],[north,w]]){
     let edge=0
     for(const [start,size]of list){
       assert.ok(start>=edge&&size>0&&start+size<=len)
       edge=start+size
     }
   }
 }
})
