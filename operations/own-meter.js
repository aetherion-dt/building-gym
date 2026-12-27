'use strict'
// A visitor's own meter file. It is read and scored inside the browser and is never sent.
// The file holds time and power only, so the heat balance cannot run. The usual pattern
// stands in for it: the average of the same hour on weekdays, Saturdays and Sundays in the
// first half of the record, scored on the second half like the two rooftop units.
const fileProblem=(code,detail={})=>Object.assign(Error(code),{code,detail})
const maxMeterFile=40e6

function meterText(bytes,language){
 const starts=(...head)=>head.every((b,i)=>bytes[i]===b)
 if(starts(0x50,0x4B)||starts(0xD0,0xCF))throw fileProblem('excel')
 if(starts(0x25,0x50,0x44,0x46))throw fileProblem('columns')
 if(starts(0xFF,0xFE))return new TextDecoder('utf-16le').decode(bytes)
 // The page language only says which older encoding to try first.
 const older=language==='ja'?['shift_jis','euc-kr']:['euc-kr','shift_jis']
 for(const name of ['utf-8',...older])try{return new TextDecoder(name,{fatal:true}).decode(bytes)}catch{}
 return new TextDecoder(older[0]).decode(bytes)
}
function lineCells(line,mark){
 if(!line.includes('"'))return line.split(mark).map(c=>c.trim())
 const out=[];let cell='',quoted=false
 for(const c of line){
  if(c==='"')quoted=!quoted
  else if(c===mark&&!quoted){out.push(cell.trim());cell=''}
  else cell+=c
 }
 return [...out,cell.trim()]
}
// The clock as written in the file: minutes after midnight, or null.
function readClock(text){
 const m=/(\d{1,2})\s*[:시時]\s*(\d{1,2})?/.exec(text)??/^\D*(\d{2})(\d{2})(?:00)?$/.exec(text)??/^(\d{1,2})$/.exec(text)
 if(!m)return null
 let hour=+m[1],minute=+(m[2]??0)
 if(/pm|오후|午後/i.test(text)&&hour<12)hour+=12
 if(/am|오전|午前/i.test(text)&&hour===12)hour=0
 return hour<=24&&minute<60&&60*hour+minute<=1440?60*hour+minute:null
}
// {day, clock, parts}: day in days since 1970. "order" tells 3/4/2026 apart.
function readStamp(text,order='md'){
 let m=/^(\d{4})\D{1,2}(\d{1,2})\D{1,2}(\d{1,2})(?!\d)(.*)$/.exec(text)??/^(\d{4})(\d{2})(\d{2})(?!\d{5})(.*)$/.exec(text),year,month,date,parts
 if(m)[,year,month,date]=m
 else{
  m=/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})(.*)$/.exec(text)
  if(!m)return null
  parts=[+m[1],+m[2]];year=m[3];[month,date]=order==='md'?parts:[parts[1],parts[0]]
 }
 const at=new Date(Date.UTC(year,month-1,date)),valid=at.getUTCMonth()===month-1&&at.getUTCDate()===+date
 return valid||parts?{day:valid?at/864e5:null,clock:readClock(m[4].replace(/^[\sT.일日]+/,'')),parts}:null
}
function readNumber(text,comma){
 const plain=(comma?text.replace(/\./g,'').replace(',','.'):text.replace(/,/g,'')).replace(/\s/g,'')
 return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(plain)?+plain:null
}

const meterUnit=/(?:^|[^a-z])([kmg]?wh?)(?![a-z])/i
// Power columns that are not the load: limits, forecasts, peaks, reactive power, meter stands and money.
const notLoad=/목표|계약|예측|기준|최대|피크|무효|역률|누적|지침|요금|target|contract|forecast|predict|limit|peak|max|reactive|factor|cumul|cost|price|目標|契約|予測|基準|最大|無効|力率|積算|料金/i
const otherQuantity=/temperature|humidity|voltage|amperes?|frequency|occupancy|irradiance|light level|온도|습도|전압|전류|조도|재실|気温|温度|湿度|電圧|電流|照度|在室|°[cf]|[%℃℉]|(?:^|[^a-z])(?:v|a|hz|lux|ppm|kva|kvarh?)(?![a-z])/i
const hourName=/^(h|hour)?\s*\d{1,2}\s*(시|時|h)?$|^\d{1,2}:\d{2}/i
// "1,234" is a thousand or a decimal comma. True when a clear figure has a decimal comma, false for a decimal point.
function decimalComma(figures){
 const some=pattern=>figures.some(c=>pattern.test(c))
 if(some(/^[-+]?(\d+|\d{1,3}(,\d{3})+)\.(\d{1,2}|\d{4,})$|^[-+]?(0*|\d{4,})\.\d+$|,\d{3}[.,]\d/))return false
 if(some(/^[-+]?(\d+|\d{1,3}(\.\d{3})+),(\d{1,2}|\d{4,})$|^[-+]?(0*|\d{4,}),\d+$|\.\d{3}[.,]\d/))return true
}

// Hourly mean power from the text of a CSV file, with a note of what was read.
function readMeterFile(text,selection){
 const lines=text.split(/\r\n|\n|\r/).map((line,i)=>[line,i+1]).filter(([line])=>line.trim()&&!line.startsWith('#'))
 if(lines.length<2)throw fileProblem('columns')
 const marks=['\t',';',',']
 // The heading is the line above the first two lines with a date in the same column. Title rows before it go.
 const dated=([line])=>marks.some(m=>{const row=lineCells(line,m);return row.length>1&&row.some(c=>readStamp(c))})
 const table=lines.slice(0,60).findIndex((line,i)=>dated(line)&&lines[i+1]&&dated(lines[i+1]))
 if(table>1)lines.splice(0,table-1)
 const count=mark=>lines[0][0].split(mark).length+lines[1][0].split(mark).length
 const mark=marks.reduce((a,b)=>count(b)>count(a)?b:a)
 const first=lineCells(lines[0][0],mark),header=!first.some(c=>readStamp(c))
 const names=header?first:first.map((_,i)=>String(i+1)),body=header?lines.slice(1):lines
 if(names.length<2)throw fileProblem('columns')
 const sample=body.filter((_,i)=>i%Math.ceil(body.length/40)===0).map(([line])=>lineCells(line,mark))
 const most=(i,test)=>sample.filter(row=>test(row[i]??'')).length*2>sample.length
 const columns=names.map((_,i)=>i),dayColumn=columns.find(i=>most(i,c=>readStamp(c)))
 if(dayColumn===undefined)throw fileProblem('time',{line:body[0][1],text:sample[0][Math.max(0,names.findIndex(n=>/time|date|stamp|일시|날짜|시각|日時|日付|時刻/i.test(n)))]??''})
 // One row per day with the hours side by side.
 if(header&&names.filter(name=>hourName.test(name)).length>=12)throw fileProblem('wide',{names:names.filter(name=>hourName.test(name))})
 let clockColumn=null
 if(!most(dayColumn,c=>readStamp(c)?.clock!=null)){
  clockColumn=columns.find(i=>i!==dayColumn&&most(i,c=>readClock(c)!=null)&&(/time|hour|시|時/i.test(names[i])||most(i,c=>/[:시時]/.test(c))))??null
  if(clockColumn===null)throw fileProblem('clock',{line:body[0][1],text:sample[0][dayColumn]})
 }
 const numeric=columns.filter(i=>i!==dayColumn&&i!==clockColumn&&sample.some(row=>[true,false].some(comma=>readNumber(row[i]??'',comma)!=null)))
 // One column has to be the load. Two that fit, such as two feeders, are not a choice to make for the reader.
 const varies=i=>new Set(sample.map(row=>row[i])).size>1
 const named=pattern=>{
  const fits=numeric.filter(i=>pattern.test(names[i])&&!notLoad.test(names[i])),moving=fits.length>1?fits.filter(varies):fits
  if(moving.length>1)throw fileProblem('several',{names:moving.map(i=>names[i])})
  return moving[0]??fits[0]
 }
 const fallback=pattern=>numeric.find(i=>pattern.test(names[i])),general=/power|demand|load|전력|수요|부하|사용량|電力|需要|使用量/i
 // Keep the physical column number: two meters may have identical labels.
 const candidates=numeric.filter(i=>!notLoad.test(names[i])&&(!otherQuantity.test(names[i])||meterUnit.test(names[i])))
 const loads=candidates.filter(i=>meterUnit.test(names[i])||general.test(names[i]))
 const options=(loads.length?loads:candidates).map(index=>({index,name:names[index]}))
 if(selection==='columns')return options
 if(selection!==undefined&&!options.some(o=>o.index===selection))throw fileProblem('power',{names:options.map(o=>o.name)})
 const powerColumn=selection??named(/kw(?!h)/i)??named(/kwh/i)??named(meterUnit)??named(general)??fallback(meterUnit)??fallback(general)??(numeric.length===1?numeric[0]:undefined)
 if(powerColumn===undefined)throw fileProblem('power',{names:names.filter((_,i)=>i!==dayColumn&&i!==clockColumn)})
 // Clear figures anywhere in the sample decide, then the whole column: 366 beside 1,905 means thousands.
 const column=body.map(([line])=>lineCells(line,mark)[powerColumn]??''),grouped=point=>column.find(c=>(point?/^[-+]?[1-9]\d{0,2}(\.\d{3})+$/:/^[-+]?[1-9]\d{0,2}(,\d{3})+$/).test(c))
 let comma=selection===undefined?decimalComma(sample.flatMap(row=>row.filter((_,i)=>i!==dayColumn&&i!==clockColumn)))??decimalComma(column):decimalComma(column)
 if(comma===undefined){
  const whole=column.some(c=>/^[-+]?[1-9]\d{0,2}$/.test(c))
  if(mark===';'&&grouped()&&!whole)throw fileProblem('comma',{text:grouped()})
  comma=!grouped()&&whole&&!!grouped(true)
 }
 const name=names[powerColumn],[,unit='']=meterUnit.exec(name)??[],energy=/h$/i.test(unit),scale={m:1000,g:1e6,w:.001}[unit[0]?.toLowerCase()]??1

 // 3/4/2026 is only clear when some day of the file is above 12.
 let order='md'
 const swapped=sample.some(row=>readStamp(row[dayColumn]??'')?.parts)?body.map(([line])=>readStamp(lineCells(line,mark)[dayColumn]??'')?.parts).filter(Boolean):[]
 if(swapped.length){
  if(swapped.some(p=>p[0]>12))order='dm'
  else if(!swapped.some(p=>p[1]>12))throw fileProblem('order',{text:sample[0][dayColumn]})
 }
 const readings=[],skipped=[];let negative=0,starts=false,ends=false
 for(const [line,number] of body){
  const row=lineCells(line,mark)
  // 1,905 without quotes falls into two cells.
  if(mark===','&&row.slice(names.length).some(Boolean)&&row.some((c,i)=>/^[-+]?\d{1,3}$/.test(c)&&/^\d{3}(\.\d+)?$/.test(row[i+1]??'')))throw fileProblem('split',{line:number,text:line.slice(0,40)})
  const stamp=readStamp(row[dayColumn]??'',order),clock=clockColumn===null?stamp?.clock:readClock(row[clockColumn]??''),value=readNumber(row[powerColumn]??'',comma)
  if(stamp?.day==null||clock==null||value===null)skipped.push(number)
  else if(value<0)negative++
  else{
   readings.push([stamp.day*1440+clock,value*scale])
   if(clock===0)starts=true;else if(clock===1440)ends=true
  }
 }
 if(!readings.length)throw fileProblem('time',{line:body[0][1],text:body[0][0].slice(0,40)})
 readings.sort((a,b)=>a[0]-b[0])
 const waits=readings.slice(1).map((r,i)=>r[0]-readings[i][0]),steps=waits.filter(Boolean).sort((a,b)=>a-b),every=steps[steps.length>>1],repeated=waits.length-steps.length
 if(!every)throw fileProblem('short',{days:1})
 if(every>60)throw fileProblem('interval',{hours:every/60})
 // 01:00 to 24:00 names the end of each reading. Count it in the hour it covers.
 if(ends&&!starts)for(const r of readings)r[0]-=every
 // The hour that repeats when summer time ends is fine. More than that is several meters in one list.
 if(repeated>24&&repeated>readings.length*.02)throw fileProblem('repeat')
 if(readings[0][1]&&readings.every(([,v])=>v===readings[0][1]))throw fileProblem('flat',{text:names[powerColumn]})
 // A running total rises again and again and hardly ever falls. Unchanged readings say nothing.
 let rises=0,falls=0
 for(let i=1;i<readings.length;i++){if(readings[i][1]>readings[i-1][1])rises++;else if(readings[i][1]<readings[i-1][1])falls++}
 if(rises>100&&falls<rises*.005)throw fileProblem('counter')
 const hours=new Map()
 for(const [t,v] of readings){const h=Math.floor(t/60),s=hours.get(h)??[0,0];hours.set(h,[s[0]+(energy?v*60/every:v),s[1]+1])}
 const enough=.75*Math.round(60/every)
 const rows=[...hours].filter(([,s])=>s[1]>=enough).map(([t,s])=>{const stamp=new Date(t*36e5).toISOString().slice(0,13);return {stamp,t,hour:+stamp.slice(-2),type:dayType(stamp),kw:s[0]/s[1]}})
 // The longest stretch of zeros. The file cannot say whether nothing ran or the meter was cut off.
 let zeros={hours:0}
 for(let i=0,from=0;i<rows.length;i++){
  if(rows[i].kw||i&&rows[i].t!==rows[i-1].t+1)from=rows[i].kw?i+1:i
  if(i-from+1>zeros.hours)zeros={hours:i-from+1,from:rows[from].stamp}
 }
 return {rows,every,energy,unit,scale,zeros,name:header?name:'',lines:body.length,skipped,negative,partial:hours.size-rows.length}
}
function judgeMeter(rows){
 const days=rows.length?Math.floor(rows.at(-1).t/24)-Math.floor(rows[0].t/24)+1:0
 if(days<28)throw fileProblem('short',{days})
 if(rows.length<400)throw fileProblem('sparse',{days,hours:rows.length})
 // Halve the hours, not the calendar, and cut at midnight.
 const start=24*Math.floor(rows[0].t/24),split=24*Math.ceil(rows[rows.length>>1].t/24),end=24*(Math.floor(rows.at(-1).t/24)+1)
 const learn=rows.filter(r=>r.t<split),known=new Set(learn.map(r=>r.type+'/'+r.hour)),later=rows.filter(r=>r.t>=split)
 if(split-start<14*24||end-split<14*24)throw fileProblem('sparse',{days,hours:rows.length})
 const test=plainAverage(learn,later.filter(r=>known.has(r.type+'/'+r.hour))),part=list=>list.length?meterError(list):null
 if(!learn.some(r=>r.kw>0)||!test.some(r=>r.kw>0))throw fileProblem('zero')
 const date=t=>new Date(t*36e5).toISOString().slice(0,10),site={learn:[date(start),date(split)],test:[date(split),date(end)]}
 return {own:true,site,rows:test,learn,all:meterError(test),weekday:part(test.filter(r=>!r.type)),weekend:part(test.filter(r=>r.type)),
  four:windowErrors(test,28),eight:windowErrors(test,56),weeks:weekTotals(test,site.test),expected:end-split}
}

// The sample is a real record already shown on this page.
const sampleSpan=['2021-06-01','2021-10-01']
const sampleMeterFile=()=>'# Rooftop cooling unit, Colchester. LBNL Field RTU, CC BY 4.0. Hourly mean power.\ntime,kW\n'+between(meterRows(measuredUnits[1][1].hours),sampleSpan).map(r=>r.stamp.replace('T',' ')+':00,'+r.kw).join('\n')+'\n'
if(typeof module!=='undefined')module.exports={readMeterFile,judgeMeter,meterText}

const plainText=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';')
function problemText({code,detail}){
 const {line,text,names,hours,days}=detail??{},list=(names??[]).filter(Boolean).slice(0,5).join(', ')
 return {
  size:()=>tr('The file is larger than 40 MB. Export hourly or 15-minute readings.','파일이 40 MB보다 큽니다. 1시간이나 15분 간격으로 내보내 주세요.','ファイルが40 MBを超えています。1時間または15分間隔で書き出してください。'),
  excel:()=>tr('This is an Excel workbook. Save it as CSV in Excel and choose that file.','엑셀 파일입니다. 엑셀에서 CSV로 저장한 파일을 골라 주세요.','Excelブックです。ExcelでCSVとして保存したファイルを選んでください。'),
  columns:()=>tr('No table found. Each line needs a time and a kW value, separated by a comma.','표를 찾지 못했습니다. 한 줄마다 시각과 kW를 쉼표로 나눠 적은 파일이 필요합니다.','表が見つかりません。1行ごとに時刻とkWをカンマで区切ったファイルが必要です。'),
  time:()=>tr(`No date in “${text}” on line ${line}. Write it like 2026-07-01 14:00.`,`${line}행의 ‘${text}’에서 날짜를 읽지 못했습니다. 2026-07-01 14:00처럼 적어 주세요.`,`${line}行目の「${text}」から日付を読み取れません。2026-07-01 14:00のように書いてください。`),
  clock:()=>tr(`“${text}” on line ${line} has a date but no time of day. Readings must be an hour apart or less.`,`${line}행의 ‘${text}’에는 날짜만 있고 시각이 없습니다. 1시간 이하 간격의 기록이 필요합니다.`,`${line}行目の「${text}」には日付だけで時刻がありません。1時間以下の間隔の記録が必要です。`),
  power:()=>list?tr(`Which column is the power? The file has ${list}. Name that column kW.`,`어느 열이 전력인지 알 수 없습니다. 파일의 열은 ${list}입니다. 전력 열의 이름을 kW로 바꿔 주세요.`,`どの列が電力か分かりません。ファイルの列は${list}です。電力の列名をkWにしてください。`):tr('No usable meter column. Label power in kW or interval energy in kWh.','계량기 열을 찾지 못했습니다. 열 이름에 전력은 kW, 구간 전력량은 kWh를 표시하세요.','メーターの列が見つかりません。列名に電力はkW、区間電力量はkWhを付けてください。'),
  several:()=>tr(`More than one column could be the power: ${list}. Keep one of them in the file.`,`전력으로 볼 수 있는 열이 여럿입니다: ${list}. 하나만 남긴 파일을 골라 주세요.`,`電力とみなせる列が複数あります: ${list}。1列だけ残したファイルを選んでください。`),
  flat:()=>tr(`Every value in the column “${text}” is the same. That is a setting, not a load.`,`‘${text}’ 열의 값이 모두 같습니다. 사용량이 아니라 설정값으로 보입니다.`,`「${text}」の値がすべて同じです。使用量ではなく設定値とみられます。`),
  wide:()=>tr(`The hours are side by side in columns (${list} …). Put them below each other, with one line for each hour.`,`시각이 가로로 나열된 표입니다(${list} …). 한 줄에 한 시각씩 세로로 바꿔 주세요.`,`時刻が横に並んだ表です（${list} …）。1行に1時刻ずつ、縦に並べ替えてください。`),
  comma:()=>tr(`“${text}” could be a thousand or a decimal. Write the numbers without a thousands comma.`,`‘${text}’의 쉼표가 천 단위인지 소수점인지 알 수 없습니다. 천 단위 쉼표를 빼고 저장해 주세요.`,`「${text}」のカンマが桁区切りか小数点か分かりません。桁区切りのカンマを外して保存してください。`),
  split:()=>tr(`Line ${line} has more values than the heading: “${text}”. Save the numbers without a thousands comma.`,`${line}행의 칸이 제목 줄보다 많습니다: ‘${text}’. 천 단위 쉼표를 빼고 저장해 주세요.`,`${line}行目の列が見出しより多くなっています: 「${text}」。桁区切りのカンマを外して保存してください。`),
  order:()=>tr(`“${text}” could be day/month or month/day. Write dates like 2026-07-01.`,`‘${text}’의 앞 숫자가 일인지 월인지 알 수 없습니다. 날짜를 2026-07-01처럼 적어 주세요.`,`「${text}」は日/月か月/日か分かりません。日付を2026-07-01のように書いてください。`),
  interval:()=>tr(`Readings are ${+hours.toFixed(1)} hours apart. One hour or less is needed.`,`기록 간격이 ${+hours.toFixed(1)}시간입니다. 1시간 이하여야 합니다.`,`記録の間隔が${+hours.toFixed(1)}時間です。1時間以下が必要です。`),
  repeat:()=>tr('Many times appear more than once, as when a file lists several meters. Keep one meter.','같은 시각이 여러 번 나옵니다. 계량기가 여럿이면 하나만 남겨 주세요.','同じ時刻が何度も出てきます。複数のメーターがある場合は1台分だけ残してください。'),
  counter:()=>tr('The values only go up, like a running total. Use kW, or kWh for each interval.','값이 계속 커지기만 합니다. 누적 지시값 대신 kW나 구간별 kWh가 필요합니다.','値が増え続けています。積算値ではなく、kWまたは区間ごとのkWhが必要です。'),
  short:()=>tr(`The file covers ${days} days. It needs 28: 14 for the pattern and 14 to check it.`,`${days}일치 기록입니다. 패턴을 만들 14일과 비교할 14일, 28일 이상이 필요합니다.`,`${days}日分の記録です。パターン用の14日と比較用の14日、28日以上が必要です。`),
  sparse:()=>tr(`Only ${hours} hours in ${days} days have readings. Too few to compare.`,`${days}일 가운데 기록이 있는 시간이 ${hours}시간뿐이라 비교하기에 부족합니다.`,`${days}日のうち記録があるのは${hours}時間だけで、比較には足りません。`),
  zero:()=>tr('Half of the file holds only zeros, so there is nothing to compare.','파일의 절반이 모두 0이라 비교할 수 없습니다.','ファイルの半分がすべて0のため、比べられません。')
 }[code]?.()??tr('The file could not be read.','파일을 읽지 못했습니다.','ファイルを読み込めませんでした。')
}

// A day or more at 0, with the hour it began.
const longZeros=({zeros})=>zeros.hours<24?'':tr(`${fmt(zeros.hours)} hours from ${zeros.from.replace('T',' ')}:00`,`${zeros.from.replace('T',' ')}시부터 ${fmt(zeros.hours)}시간`,`${zeros.from.replace('T',' ')}時から${fmt(zeros.hours)}時間`)
let ownResult=null,ownTrouble='',redrawMeter=()=>{}
const readOwn=(text,name='',index)=>{const file=readMeterFile(text,index);return Object.assign(judgeMeter(file.rows),{file,name})}
const ownMeter=()=>ownResult??=readOwn(sampleMeterFile())
let pendingLoad=0,ownSheet=null
function clearSheet(){
 pendingLoad++
 ownSheet=null;ownResult=null;ownTrouble='';meterWeek=-1
 redrawMeter()
}
function chooseMeter(value){
 const sheet=ownSheet
 if(!sheet||sheet.busy)return
 sheet.value=value
 ownResult=null;ownTrouble='';meterWeek=-1
 if(value!==''){
  try{ownResult=readOwn(sheet.text,sheet.name,Number(value))}
  catch(error){ownTrouble=problemText(error)}
 }
 redrawMeter()
}
async function openMeterFile(file){
 const request=++pendingLoad
 const sheet={name:file.name,choices:[],value:'',busy:true}
 ownSheet=sheet;ownResult=null;ownTrouble=''
 redrawMeter()
 try{
  if(file.size>maxMeterFile)throw fileProblem('size')
  const buffer=await file.arrayBuffer()
  if(request!==pendingLoad)return
  const text=meterText(new Uint8Array(buffer),lang)
  const choices=readMeterFile(text,'columns')
  if(!choices.length)throw fileProblem('power',{names:[]})
  if(choices.length>1){
   Object.assign(sheet,{choices,text})
  }else{
   ownResult=readOwn(text,file.name,choices[0].index)
   meterWeek=-1
  }
 }catch(error){
  if(request!==pendingLoad)return
  ownTrouble=problemText(error)
 }
 sheet.busy=false
 redrawMeter()
 if(sheet.choices.length>1&&meterSite===2)$('ownColumn').focus({preventScroll:true})
}
const ownFileBlock=()=>'<p id="ownIntro">'+tr('Choose a time-stamped CSV and select a meter if several are present. Use kW for power or kWh for energy per interval. The first half sets the usual weekday and hourly pattern. The second half tests it without a thermal model.','시각이 있는 CSV를 열고 전력 열이 여러 개면 계량기 하나를 선택하세요. 전력은 kW, 구간별 전력량은 kWh로 표시하세요. 앞 절반으로 요일·시각별 패턴을 만들고 뒤 절반으로 오차를 확인합니다.','時刻付きのCSVを開き、列が複数ある場合はメーターを選択します。電力はkW、区間ごとの電力量はkWhで示します。前半で曜日と時間帯のパターンを作り、後半で誤差を確認します。')+'</p>'
const ownFileRow=()=>'<div id="ownFile"><div class="head"><b id="ownName"></b><div class="ownKeys"><button id="ownPick">'+tr('Choose a CSV','CSV 파일 고르기','CSVを選ぶ')+'</button><button id="ownSample">'+tr('Download a sample','예시 파일 받기','見本をダウンロード')+'</button><input type="file" id="ownInput" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden></div></div><div id="ownOptions" hidden><label for="ownColumn">'+tr('Power column','전력 열 선택','電力の列を選択')+'</label><select id="ownColumn" aria-describedby="ownNote"></select></div><button id="ownClear" hidden>'+tr('Clear file','파일 비우기','ファイルを解除')+'</button><p id="ownNote" role="status"></p></div>'
function bindOwnFile(redraw){
 redrawMeter=redraw
 $('ownColumn').onchange=e=>chooseMeter(e.target.value)
 $('ownClear').onclick=()=>{clearSheet();$('ownPick').focus({preventScroll:true})}
 $('ownPick').onclick=()=>$('ownInput').click()
 $('ownInput').onchange=e=>{const file=e.target.files[0];if(file)openMeterFile(file);e.target.value=''}
 $('ownSample').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([sampleMeterFile()],{type:'text/csv;charset=utf-8'}));a.download='rooftop-unit-colchester-2021.csv'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
}
function drawOwnFile(r){
 const col=$('ownColumn'),sheet=ownSheet
 $('ownClear').hidden=!sheet
 $('ownOptions').hidden=!sheet?.choices.length
 if(sheet?.choices.length){
  const prompt=tr('Choose a meter','계량기를 선택하세요','メーターを選択')
  if(col.sheet!==sheet){
   col.sheet=sheet
   col.replaceChildren(new Option(prompt,''))
   for(const {name,index} of sheet.choices)col.add(new Option((index+1)+' · '+name,String(index)))
  }
  col.value=sheet.value
 }else{
  col.sheet=null
  col.replaceChildren()
 }
 $('ownName').textContent=sheet?.name||r.name||tr('Sample: metered at Colchester','예시: 콜체스터 냉방기 실측 기록','見本: コルチェスターの実測記録')
 $('ownNote').classList.toggle('error',!!ownTrouble)
 if(sheet&&(sheet.busy||ownTrouble||sheet.choices.length&&sheet.value==='')){
  $('ownNote').textContent=ownTrouble||(sheet.busy?tr('Reading the file…','파일을 읽는 중입니다…','ファイルを読み込んでいます…'):
   tr('Choose one column to compare its readings. The numbers indicate column positions.','비교할 전력 열을 하나 고르세요. 앞의 숫자는 파일의 열 번호입니다.','比較する電力の列を選択してください。先頭の数字はファイルの列番号です。'))
  return
 }
 // What the verdict rests on, beside the button: the column that was taken and any day of zeros.
 const taken=r.name?tr('Power column: ','전력 열: ','電力の列: ')+(r.file.name||tr('no name','이름 없음','名前なし'))+(longZeros(r.file)?' · '+tr('0 without a break: ','0이 이어진 시간: ','0が続いた時間: ')+longZeros(r.file):'')+' · ':''
 $('ownNote').textContent=ownTrouble||taken+tr('The file is read in this browser only. Nothing is sent.','파일은 이 브라우저 안에서만 읽고 어디로도 보내지 않습니다.','ファイルはこのブラウザ内だけで読み、どこにも送りません。')
}
// The three sections under the charts, for a file instead of a rooftop unit.
function drawOwnNotes(r,percent,plain){
 const {file,site}=r,last=new Date(Date.parse(site.test[1])-864e5).toISOString().slice(0,10)
 const read=[[tr('Power column','전력 열','電力の列'),plainText(file.name||tr('no name','이름 없음','名前なし'))+(!file.unit?tr(', no unit, read as kW',' · 단위가 없어 kW로 봄',' · 単位がないためkWとして扱う'):/^kw$/i.test(file.unit)?'':tr(', turned into kW',' · kW로 환산',' · kWに換算'))],
  [tr('Interval','간격','間隔'),file.every===60?tr('1 hour','1시간','1時間'):tr(file.every+' minutes',file.every+'분',file.every+'分')],
  [tr('Period','기간','期間'),site.learn[0]+' – '+last],
  [tr('Lines read','읽은 줄','読めた行'),fmt(file.lines-file.skipped.length-file.negative)+' / '+fmt(file.lines)],
  file.skipped.length&&[tr('Lines not read','읽지 못한 줄','読めない行'),fmt(file.skipped.length)+' ('+file.skipped.slice(0,3).join(', ')+(file.skipped.length>3?' …':'')+')'],
  file.negative&&[tr('Below zero, left out','음수라서 뺀 줄','負の値で除外'),fmt(file.negative)],
  longZeros(file)&&[tr('0 without a break','0이 이어진 시간','0が続いた時間'),longZeros(file)],
  file.partial&&[tr('Hours with few readings, left out','기록이 적어 뺀 시간','記録が少なく除外した時間'),fmt(file.partial)]].filter(Boolean)
 $('mcTime').innerHTML='<h3>'+tr('What was read','읽은 내용','読み取った内容')+'</h3><table><tbody>'+read.map(([k,v])=>'<tr><th scope="row">'+k+'</th><td>'+v+'</td></tr>').join('')+'</tbody></table>'
 const bars=[[tr('4 weeks, usual','4주 합계 · 보통','4週間 · 通常'),r.four?.typical],[tr('4 weeks, worst','4주 합계 · 최대','4週間 · 最大'),r.four?.worst],[tr('8 weeks, worst','8주 합계 · 최대','8週間 · 最大'),r.eight?.worst]],scale=Math.max(1,...bars.map(b=>b[1]??0))*1.05
 $('mcSaving').innerHTML='<h3>'+tr('How small a saving could this meter confirm?','이 계량기로 얼마나 작은 절감까지 확인할 수 있나요?','このメーターでどれだけ小さな削減まで確かめられる？')+'</h3><div class="mcBars">'+bars.map(([name,v])=>'<span>'+name+'</span><div><i class="fine" style="width:'+100*(v??0)/scale+'%"></i></div><b>'+(v==null?'—':percent(v))+'</b>').join('')+'</div><p>'+
  (r.four?tr('Four-week totals were off by up to '+percent(r.four.worst)+'. If nothing was changed in that time, a smaller saving cannot be told apart within four weeks.','4주 합계가 최대 '+percent(r.four.worst)+' 어긋났습니다. 그동안 운영을 바꾸지 않았다면, 이보다 작은 절감은 4주 기록으로 구별할 수 없습니다.','4週間の合計は最大'+percent(r.four.worst)+'ずれました。その間に運用を変えていなければ、これより小さな削減は4週間の記録では見分けられません。')
   :tr('Four-week totals need at least 28 days with few gaps in the second half.','4주 합계를 내려면 뒤 절반에 빠진 시간이 적은 28일 이상의 기록이 필요합니다.','4週間の合計には、後半に欠けの少ない28日以上の記録が必要です。'))+'</p>'
 $('mcMissing').innerHTML='<h3>'+tr('What stays unchecked','확인하지 못한 것','確認できなかったこと')+'</h3><p><b>'+tr('Weather','날씨','天気')+'</b> '+tr('Without a temperature, power that rose or fell with the weather counts as a miss.','기온이 없으므로 더위나 추위로 달라진 전력도 오차로 잡힙니다.','気温がないため、暑さや寒さで変わった電力も誤差に入ります。')+'</p><p><b>'+tr('Holidays','공휴일','祝日')+'</b> '+tr('Counted like any other weekday.','평일과 똑같이 봅니다.','平日と同じに扱います。')+'</p>'+(longZeros(file)?'<p><b>'+tr('Zeros','0 기록','0の記録')+'</b> '+tr('Counted as no use. If the meter was cut off then, delete those lines and choose the file again.','쓰지 않은 것으로 봅니다. 계량기가 끊긴 때라면 그 줄을 지우고 다시 골라 주세요.','使用なしとして扱います。計測が途切れていた場合は、その行を消して選び直してください。')+'</p>':'')
 $('mcMethod').textContent=tr('The first half is averaged by hour, separately for weekdays, Saturdays and Sundays, and repeated over the second half. There is no heat balance. Readings shorter than an hour become hourly means, and hours with under 75% of their readings are left out. The same method is off by '+plain.join(' and ')+' hour by hour at the two rooftop units.','앞 절반을 평일·토요일·일요일로 나눠 시각별로 평균하고, 뒤 절반에 그대로 되풀이합니다. 열 계산은 하지 않습니다. 1시간보다 짧은 기록은 시간 평균으로 바꾸고, 기록이 75%에 못 미치는 시간은 뺍니다. 같은 방법을 냉방기 두 대에 쓰면 시간마다 '+plain.join('와 ')+' 어긋납니다.','前半を平日・土曜・日曜に分けて時刻ごとに平均し、後半にそのまま繰り返します。熱計算はしません。1時間より短い記録は1時間平均にし、記録が75%に満たない時間は除きます。同じ方法を空調機2台に使うと、1時間ごとに'+plain.join('と')+'ずれます。')
}
