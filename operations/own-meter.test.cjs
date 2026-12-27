'use strict'
const assert=require('node:assert/strict'),{test}=require('node:test')
const vm=require('node:vm'),fs=require('node:fs')
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8'),source=['units.js','meter-check.js','own-meter.js'].map(read).join('\n')
const load=lang=>vm.runInNewContext(source+'\n;({readMeterFile,judgeMeter,meterText,sampleMeterFile,problemText,meterRows,between,measuredUnits,fileProblem})',{TextDecoder,lang,tr:(en,ko,ja)=>({en,ko,ja})[lang]})
const own=load('en'),same=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)))
const code=(text,expected)=>{try{own.judgeMeter(own.readMeterFile(text).rows)}catch(e){assert.equal(e.code,expected,e.stack);return e.detail}assert.fail('accepted a file that is '+expected)}
const pad=n=>String(n).padStart(2,'0')
// A made-up building: 10 kW on weekdays 08–18, 2 kW otherwise. "grow" changes the second half.
const start=Date.UTC(2026,5,1)
function lines(days,step,write,value=t=>{const d=new Date(t),h=d.getUTCHours(),w=d.getUTCDay();return w%6&&h>=8&&h<18?10:2}){
 const out=[];for(let t=start;t<start+days*864e5;t+=step*6e4){const d=new Date(t);out.push(write([d.getUTCFullYear(),pad(d.getUTCMonth()+1),pad(d.getUTCDate()),pad(d.getUTCHours()),pad(d.getUTCMinutes())],value(t),d))}return out.join('\n')
}
const plainLines=(days,step=60,value)=>'time,kW\n'+lines(days,step,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v}`,value)

test('the sample is the Colchester record and gets its error from the usual pattern',()=>{
 const text=own.sampleMeterFile(),file=own.readMeterFile(text),unit=own.between(own.meterRows(own.measuredUnits[1][1].hours),['2021-06-01','2021-10-01'])
 same(file.rows.map(r=>[r.stamp,r.kw]),unit.map(r=>[r.stamp,r.kw]))
 assert.match(text.split('\n')[0],/^# .*LBNL Field RTU, CC BY 4\.0/)
 // The same figures worked out here, without the page's helpers.
 const r=own.judgeMeter(file.rows),kind=s=>({0:'sun',6:'sat'})[new Date(s+':00Z').getUTCDay()]??'work',cells={},cut=r.site.test[0]
 for(const u of unit)if(u.stamp<cut)(cells[kind(u.stamp)+u.stamp.slice(11)]??=[]).push(u.kw)
 const mean=v=>v.reduce((a,b)=>a+b,0)/v.length,later=unit.filter(u=>u.stamp>=cut).map(u=>[u.kw,mean(cells[kind(u.stamp)+u.stamp.slice(11)])])
 const total=later.reduce((s,[k])=>s+k,0)
 assert(Math.abs(r.all.hourly-100*later.reduce((s,[k,m])=>s+Math.abs(k-m),0)/total)<1e-9)
 assert(Math.abs(r.all.bias-100*later.reduce((s,[k,m])=>s+m-k,0)/total)<1e-9)
 assert.equal(r.learn.length+r.rows.length,unit.length)
})
test('a repeating load has no error and a tenth more use shows as such',()=>{
 const steady=own.judgeMeter(own.readMeterFile(plainLines(84)).rows)
 assert.equal(steady.all.hourly,0);assert.equal(steady.four.worst,0);assert.equal(steady.weeks.length,6)
 const cut=Date.parse(steady.site.test[0]),usual=t=>{const d=new Date(t),h=d.getUTCHours();return d.getUTCDay()%6&&h>=8&&h<18?10:2}
 const grown=own.judgeMeter(own.readMeterFile(plainLines(84,60,t=>usual(t)*(t>=cut?1.1:1))).rows)
 assert(Math.abs(grown.all.bias+100/11)<1e-9);assert(Math.abs(grown.four.worst-100/11)<1e-9)
})
test('common exports read alike',()=>{
 const expected=own.readMeterFile(plainLines(28)).rows.map(r=>[r.stamp,r.kw])
 const files={
  semicolon:'Zeit;Leistung kW\n'.replace('Zeit','Date')+lines(28,60,([y,m,d,h,i],v)=>`${d}.${m}.${y} ${h}:${i};${v},0`),
  tab:'date\ttime\tDemand (kW)\n'+lines(28,60,([y,m,d,h,i],v)=>`${y}/${m}/${d}\t${h}:${i}\t${v}`),
  korean:'날짜,시각,역률,전력(kW)\n'+lines(28,60,([y,m,d,h,i],v)=>`${y}. ${+m}. ${+d}.,${+h<12?'오전':'오후'} ${+h%12||12}:${i},0.98,"${v}.0"`),
  energy:'일시,사용량(kWh)\n'+lines(28,15,([y,m,d,h,i],v)=>`${y}-${m}-${d}T${h}:${i}:00,${v/4}`),
  american:'Time,Power (W)\n'+lines(28,30,([y,m,d,h,i],v)=>`${+m}/${+d}/${y} ${+h%12||12}:${i} ${+h<12?'AM':'PM'},"${v},000"`),
  compact:'date,hour,kW\n'+lines(28,60,([y,m,d,h,i],v)=>`${y}${m}${d},${h}${i},${v}`),
  headless:lines(28,60,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v}`)
 }
 for(const [name,text] of Object.entries(files))same([name,own.readMeterFile(text).rows.map(r=>[r.stamp,+r.kw.toFixed(9)])],[name,expected])
 // 24:00 belongs to the next day, repeated hours are averaged, blanks and negatives are left out and counted.
 const odd=own.readMeterFile('time,kW\n2026-06-01 22:00,1\n2026-06-01 23:00,2\n2026-06-01 24:00,3\n2026-06-02 00:00,5\n2026-06-02 01:00,\n2026-06-02 02:00,-4\n2026-06-02 03:00,n/a\n2026-06-02 04:00,6')
 same(odd.rows.map(r=>[r.stamp,r.kw]),[['2026-06-01T22',1],['2026-06-01T23',2],['2026-06-02T00',4],['2026-06-02T04',6]])
 same([odd.skipped,odd.negative],[[6,8],1])
})
test('units, decimal commas and title rows are not misread',()=>{
 const base=t=>{const d=new Date(t),h=d.getUTCHours();return d.getUTCDay()%6&&h>=8&&h<18?1500.5:20.5}
 const expected=own.readMeterFile(plainLines(28,60,base)).rows.map(r=>[r.stamp,r.kw]),dash=([y,m,d,h,i])=>`${y}-${m}-${d} ${h}:${i}`
 const german=v=>v.toFixed(1).replace('.',',').replace(/^(\d)(\d{3}),/,'$1.$2,'),files={
  quoted:'time,kW\n'+lines(28,60,(p,v)=>`"${dash(p)}","${String(v).replace('.',',')}"`,base),
  grouped:'time;kW\n'+lines(28,60,(p,v)=>`${dash(p)};${german(v)}`,base),
  thousands:'time\tkW\n'+lines(28,60,(p,v)=>`${dash(p)}\t${v>999?'1,500.5':v}`,base),
  Wh:'time,Energy (Wh)\n'+lines(28,15,(p,v)=>`${dash(p)},${v*250}`,base),
  MWh:'time,MWh\n'+lines(28,30,(p,v)=>`${dash(p)},${v/2000}`,base),
  MW:'time,load_MW\n'+lines(28,60,(p,v)=>`${dash(p)},${v/1000}`,base),
  titled:'Main building,,\nExported,2026-07-01,\n\ntime,note,kW\n'+lines(28,60,(p,v)=>`${dash(p)},ok,${v}`,base),
  zone:'time,kW\n'+lines(28,60,([y,m,d,h,i],v)=>`${y}-${m}-${d}T${h}:${i}:00.000+09:00,${v}`,base),
  excel:'日時,電力(kW)\n'+lines(28,60,([y,m,d,h],v)=>`${y}/${+m}/${+d} ${+h}:00,${v}`,base),
  written:'일시,전력(kW)\n'+lines(28,60,([y,m,d,h],v)=>`${y}년 ${+m}월 ${+d}일 ${+h}시,${v}`,base)
 }
 for(const [name,text] of Object.entries(files))same([name,own.readMeterFile(text).rows.map(r=>[r.stamp,+r.kw.toFixed(6)])],[name,expected])
 // Whole numbers with a thousands comma, and a column without a unit.
 const whole=own.readMeterFile('time\t사용량\n'+lines(28,60,(p,v)=>`${dash(p)}\t${v>999?'1,500':'20'}`,base))
 same([...new Set(whole.rows.map(r=>r.kw))].sort((a,b)=>a-b),[20,1500]);assert.equal(whole.unit,'')
 assert.equal(own.readMeterFile(files.Wh).unit,'Wh')
})
test('a thousands comma is never read as a decimal comma',()=>{
 const base=t=>{const d=new Date(t),h=d.getUTCHours();return d.getUTCDay()%6&&h>=8&&h<18?1905:366},dash=([y,m,d,h,i])=>`${y}-${m}-${d} ${h}:${i}`
 const expected=own.readMeterFile(plainLines(28,60,base)).rows.map(r=>[r.stamp,r.kw]),table=(mark,write)=>'일시'+mark+'전력(kW)\n'+lines(28,60,(p,v)=>dash(p)+mark+write(v),base)
 for(const [mark,write] of [[';',v=>v.toLocaleString('en')],[';',v=>v.toLocaleString('de')],['\t',v=>v.toLocaleString('en')],[',',v=>`"${v.toLocaleString('en')}"`],[';',v=>v.toFixed(3).replace('.',',')]])same(own.readMeterFile(table(mark,write)).rows.map(r=>[r.stamp,r.kw]),expected)
 // Figures below ten with three decimals show themselves by a leading zero, in any line of the file.
 same([...new Set(own.readMeterFile(table(';',v=>v>999?'1,905':'0,366')).rows.map(r=>r.kw))],[.366,1.905])
 // Nothing in the file tells 1,905 from 1.905, or the comma split the number in two.
 same(code(table(';',v=>v>999?'2,905':'1,366'),'comma'),{text:'1,366'})
 same(code(table(',',v=>v.toLocaleString('en')),'split'),{line:10,text:'2026-06-01 08:00,1,905'})
 // An empty or written cell after the last heading is no thousand.
 same(own.readMeterFile(table(',',v=>v+',')).rows.length,28*24);same(own.readMeterFile(table(',',v=>v+',ok')).rows.length,28*24)
})
test('the load is told from limits, forecasts and peaks, and two loads are refused',()=>{
 const dash=([y,m,d,h,i])=>`${y}-${m}-${d} ${h}:${i}`,table=(names,write)=>'일시,'+names+'\n'+lines(28,60,(p,v)=>dash(p)+','+write(v))
 const expected=own.readMeterFile(plainLines(28)).rows.map(r=>[r.stamp,r.kw])
 for(const [names,write,taken] of [
  ['목표전력(kW),현재전력(kW),예측전력(kW)',v=>`900,${v},${v*1.1}`,'현재전력(kW)'],
  ['계약전력(kW),사용전력량(kWh),현재전력(kW)',v=>`1000,${v},${v}`,'현재전력(kW)'],
  ['사용량(kWh),최대수요(kW),무효전력(지상)',v=>`${v},${v*1.3},1`,'사용량(kWh)'],
  ['Limit kW,Main kW',v=>`500,${v}`,'Main kW'],
  ['Rated kW,Main kW',v=>`500,${v}`,'Main kW'],
  ['최대수요(kW)',v=>v,'최대수요(kW)']
 ]){const file=own.readMeterFile(table(names,write));same([names,file.name,file.rows.map(r=>[r.stamp,r.kw])],[names,taken,expected])}
 same(code(table('동관(kW),서관(kW)',v=>`${v},${v+1}`),'several'),{names:['동관(kW)','서관(kW)']})
 same(code(table('목표전력(kW)',()=>900),'flat'),{text:'목표전력(kW)'})
})
test('hours in columns are named as the reason',()=>{
 const hours=Array.from({length:24},(_,h)=>h),days=write=>Array.from({length:30},(_,d)=>`2026-09-${pad(d+1)},`+hours.map(write).join(',')).join('\n')
 for(const [head,write] of [[hours.map(h=>h+1+'시').join(','),h=>h+.5],[hours.map(h=>h+1+'시').join(','),h=>h+10],[hours.map(h=>pad(h)+':00').join(','),h=>h+.5]])same(code('일자,'+head+'\n'+days(write),'wide').names.length,24)
})
test('01:00 to 24:00 names the end of each hour',()=>{
 const expected=own.readMeterFile(plainLines(28)).rows.map(r=>[r.stamp,r.kw]),r=own.readMeterFile('일자,시간,전력(kW)\n'+lines(28,60,([y,m,d,h],v)=>`${y}-${m}-${d},${+h+1},${v}`))
 same(r.rows.map(r=>[r.stamp,r.kw]),expected)
 const quarter=own.readMeterFile('일자,시간,사용량(kWh)\n'+lines(28,15,([y,m,d,h,i],v)=>{const at=+h*60+ +i+15;return `${y}-${m}-${d},${pad(Math.floor(at/60))}:${pad(at%60)},${v/4}`}))
 same(quarter.rows.map(r=>[r.stamp,r.kw]),expected)
})
test('a day or more of zeros is pointed out',()=>{
 const off=Date.UTC(2026,5,20),write=([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v}`
 const read=length=>own.readMeterFile('time,kW\n'+lines(40,60,write,t=>t>=off&&t<off+length*36e5?0:5+new Date(t).getUTCHours())).zeros
 same(read(72),{hours:72,from:'2026-06-20T00'});same(read(0),{hours:0})
})
test('several meters in one file are refused, not averaged',()=>{
 code('time,meter,kW\n'+lines(30,60,([y,m,d,h,i],v)=>['A','B'].map((id,k)=>`${y}-${m}-${d} ${h}:${i},${id},${v*(k+1)}`).join('\n')),'repeat')
})
test('older Korean and Japanese files and Unicode text are decoded',()=>{
 const euckr=Uint8Array.from([0xC0,0xFC,0xB7,0xC2]),sjis=Uint8Array.from([0x93,0x64,0x97,0xCD])
 assert.equal(own.meterText(euckr,'ko'),'전력');assert.equal(own.meterText(sjis,'ja'),'電力')
 assert.equal(own.meterText(new TextEncoder().encode('\ufeff전력'),'ko'),'전력')
 // A Korean export opened with the page in Japanese: 최대수요, 사용량.
 assert.equal(own.meterText(Uint8Array.from([0xC3,0xD6,0xB4,0xEB,0xBC,0xF6,0xBF,0xE4,0x2C,0xBB,0xE7,0xBF,0xEB,0xB7,0xAE]),'ja'),'최대수요,사용량')
 assert.equal(own.meterText(Uint8Array.from([0xFF,0xFE,0x6B,0,0x57,0]),'en'),'kW')
 for(const head of [[0x50,0x4B,3,4],[0xD0,0xCF,0x11,0xE0]])assert.throws(()=>own.meterText(Uint8Array.from(head),'ko'),e=>e.code==='excel')
})
test('a running total is told from power that seldom changes',()=>{
 const minute=(value)=>'time,kWh\n'+lines(29,1,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v}`,value)
 // One-minute readings that step once an hour fall only once a day, and are still power.
 const steps=own.readMeterFile(minute(t=>1+new Date(t).getUTCHours()))
 assert.equal(steps.rows.length,29*24);assert(Math.abs(steps.rows[5].kw-6*60)<1e-9)
 // A counter that stands still at night and was reset once is a running total.
 let total=5000;code(minute(t=>{const d=new Date(t),h=d.getUTCHours();if(d.getUTCDate()===9&&!h&&!d.getUTCMinutes())total=0;return total+=h>7&&h<20?1:0}),'counter')
})
test('a wrong file is refused with its reason',()=>{
 code('','columns');code('hello','columns');code('one line\nof prose\nand more','columns')
 same(code('name,kW\nAnna,3\nBen,4\nCleo,5','time'),{line:2,text:'Anna'})
 same(code('day,kW\n'+lines(40,1440,([y,m,d],v)=>`${y}-${m}-${d},${v}`),'clock'),{line:2,text:'2026-06-01'})
 same(code('time,kW\n'+lines(40,1440,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v}`),'interval'),{hours:24})
 same(code('time,north,south\n'+lines(30,60,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v},${v}`),'power'),{names:['north','south']})
 code('time,kW\n'+lines(5,60,([y,m,d,h,i],v)=>`${+d}/${+m}/${y} ${h}:${i},${v}`),'order')
 let total=1000;code('time,kWh\n'+lines(40,60,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${total+=v}`),'counter')
 same(code(plainLines(20),'short'),{days:20})
 code(plainLines(60,60,()=>0),'zero')
 code('time,kW\n'+lines(60,60,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v}`).split('\n').filter((_,i)=>i<72||i>1390).join('\n'),'sparse')
})
test('every refusal is explained in the reader’s language',()=>{
 const detail={line:3,text:'abc',names:['north','south'],hours:24,days:20},codes=['size','excel','columns','time','clock','power','several','flat','wide','comma','split','order','interval','counter','repeat','short','sparse','zero']
 for(const lang of ['en','ko','ja']){
  const {problemText}=load(lang),messages=codes.map(c=>problemText({code:c,detail}))
  assert.equal(new Set(messages).size,codes.length)
  for(const m of messages){assert.doesNotMatch(m,/undefined|NaN|null/);assert.equal(/[가-힣]/.test(m),lang==='ko');assert.equal(/[ぁ-ん]/.test(m),lang==='ja')}
  assert(problemText({}).length>10)
 }
})
test('nothing leaves the browser',()=>assert.doesNotMatch(read('own-meter.js'),/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|https?:/))

test('choose independently metered lights and HVAC by index with per-interval units',()=>{
 const text='time,Area kW,Area kW,AHU kWh,Target kW,Temperature (C)\n'+lines(28,30,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i},${v},${2*v},${1.5*v},300,24`)
 same(own.readMeterFile(text,'columns'),[{index:1,name:'Area kW'},{index:2,name:'Area kW'},{index:3,name:'AHU kWh'}])
 const rooms=[1,2,3].map(i=>own.readMeterFile(text,i).rows)
 for(let i=0;i<rooms[0].length;i++){
  assert.equal(rooms[1][i].kw,2*rooms[0][i].kw)
  assert.equal(rooms[2][i].kw,3*rooms[0][i].kw)
 }
 for(const invalid of [0,4,5,100,-1,null])assert.throws(()=>own.readMeterFile(text,invalid),e=>e.code==='power')
})
test('parse a selected meter without borrowing a decimal separator from its neighbour',()=>{
 const text='시각;동관 kW;서관 kW\n'+lines(30,60,([y,m,d,h,i],v)=>`${y}-${m}-${d} ${h}:${i};${v},5;${v}.25`)
 const a=own.readMeterFile(text,1),b=own.readMeterFile(text,2)
 assert.equal(a.rows[0].kw,2.5)
 assert.equal(b.rows[0].kw,2.25)
})

test('The file picker excludes other measurements when no load is labeled',()=>{
 const raw='time,Voltage (V),온도,湿度,CO2 ppm,Forecast kW,Power factor\n'+lines(30,60,([y,m,d,h,i],v)=>[y+'-'+m+'-'+d+' '+h+':'+i,230,21,45,425,v,.9].join(','))
 same(own.readMeterFile(raw,'columns'),[])
 same(own.readMeterFile(raw.replace('온도','East'),'columns'),[{index:2,name:'East'}])
})
