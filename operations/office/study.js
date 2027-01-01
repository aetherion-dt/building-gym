'use strict'

// Horizontal runs in metres, measured east from the west wall or south from north.
// Simplified clear spans and openings from Melgaard et al., Figures 11–13.
// Projecting columns and recesses are omitted. There is no shared floor datum.
const officeStudy = (() => {
  const rooms = {
    A: { w:5.46, d:4.56, west:[[.46,1.3],[3.06,.65]], north:[], door:['e',.47], panel:1.80 },
    B: { w:5.46, d:4.56, west:[[1.24,1.95]], north:[], door:['e',3.02], panel:2.76 },
    C: { w:5.46, d:3.605, west:[[1.065,1.3]], north:[], door:['e',.47], panel:1.80 },
    D: { w:5.46, d:6.695, west:[[4.63,1.3]], north:[[1.38,1.95]], door:['e',5.155], panel:6.45 },
    E: { w:4.84, d:4.96, west:[], north:[[.35,1.3],[2.95,.65]], door:['s',3.3], panel:3.04 },
    F: { w:5.22, d:4.96, west:[], north:[[1.24,1.3],[3.19,1.3]], door:['s',.47], panel:1.81 }
  }
  const codes=Object.keys(rooms)
  const summer='2023-06-06', spring='2023-03-13'
  const dates=[summer,spring]
  const chapters=[
    {room:'A',day:summer,from:1230,at:1240,end:1330,marks:[1240,1300,1305]},
    {room:'B',day:summer,from:1630,at:1725,end:1830,marks:[1630,1725,1730]},
    {room:'D',day:spring,from:1255,at:1325,end:1355,marks:[1320,1325,1330]},
    {room:'E',day:summer,from:1200,at:1330,end:1500,marks:[1230,1330,1450]}
  ]
  const index=value=>{
    const hour=Math.floor(value/100), min=value%100
    if(!Number.isInteger(value)||hour<7||hour>=19||min<0||min>=60||min%5!==0)return -1
    return (hour-7)*12+min/5
  }
  const two=n=>String(n).padStart(2,'0')
  const time=i=>two(7+Math.floor(i/12))+':'+two((i%12)*5)
  const parse=t=>/^\d\d:\d\d$/.test(t||'')?index(Number(t.replace(':',''))):-1
  function read(data,day,room,i) {
    const row=data[day]?.[i], pos=codes.indexOf(room)
    if(!row || pos<0)return null
    const [on,setting,lux,count,co2,temp]=row[pos+1]
    return {on,setting,lux,count,co2,temp,solar:row[0],mismatch:!!on!==(setting>0)}
  }
  function span(data,day,room,i) {
    const test=j=>read(data,day,room,j)?.mismatch
    if(!test(i))return null
    let lo=i,hi=i
    while(test(lo-1))lo--
    while(test(hi+1))hi++
    return {lo,hi,n:hi-lo+1}
  }
  function selection(q){
    const day=dates.includes(q.get('day'))?q.get('day'):summer
    const room=codes.includes(q.get('room'))?q.get('room'):'A'
    const c=chapters.find(c=>c.day===day&&c.room===room)
    const i=parse(q.get('at')),at=i<0?(c?index(c.at):index(1240)):i
    return {day,room,at,all:q.get('range')==='day'||!c||at<index(c.from)||at>index(c.end)}
  }
  return {dates,rooms,codes,chapters,index,time,read,span,selection,parse}
})()
if(typeof module !== 'undefined')module.exports=officeStudy
