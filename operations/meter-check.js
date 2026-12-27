'use strict'
// Model versus meter. The one-minute heat balance of this demo (heatStep) runs with
// the outdoor temperature recorded at two rooftop units and is compared with their
// power meters. Building facts missing from the dataset are fitted on the first
// weeks only. The error is always taken on later weeks.
const meterSites=[
 {file:1,learn:['2020-07-31','2020-10-01'],test:['2021-06-01','2021-10-01'],fit:{
  office:{area:447.75,on:49.5,off:2.15,ach:1.07,set:21.92,fan:1.99},
  learned:{area:323.12,on:63.5,off:4.34,ach:3.22,set:20.63,fan:1.52},
  log:{area:299.79,on:57.39,off:0,ach:2.75,set:21.42,fan:3}}},
 {file:0,learn:['2021-08-10','2021-08-25'],test:['2021-08-25','2021-09-30'],fit:{
  office:{area:145.19,on:92.4,off:0,ach:6,set:28,fan:3},
  learned:{area:317.45,on:44.11,off:0,ach:6,set:20.06,fan:0},
  log:{area:310.82,on:45.24,off:0,ach:6,set:19.53,fan:0}}}
]
// Error of four-week totals with hours learned from earlier weeks, in percent.
// Shown next to every saving. meter-check.test.cjs recomputes it from the records.
const fourWeekError={typical:[14,21],worst:27}
const hourNumber=stamp=>Date.parse(stamp+':00:00Z')/3600000
const dayType=stamp=>{const d=new Date(stamp+':00:00Z').getUTCDay();return d===6?1:d===0?2:0}
const meterRows=hours=>hours.map(([stamp,kw,outdoor,humidity,indoor])=>({stamp,t:hourNumber(stamp),hour:+stamp.slice(-2),type:dayType(stamp),kw,outdoor,indoor}))
const between=(rows,[from,to])=>rows.filter(r=>r.stamp>=from&&r.stamp<to)

// The unit counts as running above a tenth of its near-peak power in the learning weeks.
function runningLevel(rows){
 const sorted=rows.map(r=>r.kw).sort((a,b)=>a-b)
 return .1*sorted[Math.floor(sorted.length*.95)]
}
// Three ways to know when the unit runs: assumed office hours, the habit of the
// learning weeks, or the on/off state read from the meter itself.
function runningHours(rows,mode){
 if(mode==='office')return r=>r.type===0&&r.hour>=8&&r.hour<19
 const level=runningLevel(rows)
 if(mode==='log')return r=>r.kw>level
 const seen={}
 for(const r of rows)(seen[r.type+'/'+r.hour]??=[]).push(r.kw>level)
 return r=>{const v=seen[r.type+'/'+r.hour];return !!v&&v.filter(Boolean).length*2>=v.length}
}

// q: conditioned area, heat gains while on and off (W/m²), air changes, setpoint, fan kW.
// heatStep holds 22 °C, so both temperatures shift by the setpoint difference.
function simulateMeter(rows,q,running,step=heatStep){
 const zone={area:1},shift=22-q.set
 let indoor=0,last=null
 return rows.map((r,i)=>{
  if(!last||r.t!==last.t+1)indoor=r.indoor
  const next=rows[i+1]?.t===r.t+1?rows[i+1]:r,on=running(r)
  let cooling=0
  for(let m=0;m<60;m++){
   const outdoor=r.outdoor+(next.outdoor-r.outdoor)*m/60
   const s=step(zone,indoor+shift,outdoor+shift,on?q.ach:.5,0,on?q.on:q.off,0,on&&indoor>q.set)
   indoor=s.next-shift
   cooling-=s.hvac/60
  }
  last=r
  return {...r,on,model:q.area*cooling/3500+(on?q.fan:.03)}
 })
}

function meterError(rows){
 let meter=0,signed=0,absolute=0,square=0
 for(const r of rows){const d=r.model-r.kw;meter+=r.kw;signed+=d;absolute+=Math.abs(d);square+=d*d}
 const n=rows.length
 return {n,meter,model:meter+signed,bias:100*signed/meter,hourly:100*absolute/meter,cv:100*Math.sqrt(square/n)/(meter/n)}
}
const mean=(rows,f)=>rows.length?rows.reduce((s,r)=>s+f(r),0)/rows.length:null
function hourProfile(rows,type){
 return Array.from({length:24},(_,hour)=>{
  const v=rows.filter(r=>r.hour===hour&&(type==null||(type?r.type>0:r.type===0)))
  return {hour,n:v.length,meter:mean(v,r=>r.kw),model:mean(v,r=>r.model),error:mean(v,r=>Math.abs(r.model-r.kw))}
 })
}
// Totals over every window of whole days. Windows with under 90% of their hours are left out.
function windowErrors(rows,days){
 const dayOf=r=>Math.floor(r.t/24),sums=new Map()
 for(const r of rows){
  const s=sums.get(dayOf(r))??[0,0,0]
  sums.set(dayOf(r),[s[0]+1,s[1]+r.kw,s[2]+r.model])
 }
 const first=dayOf(rows[0]),end=dayOf(rows.at(-1)),errors=[]
 for(let d=first;d+days-1<=end;d++){
  let n=0,meter=0,model=0
  for(let k=0;k<days;k++){const s=sums.get(d+k);if(s){n+=s[0];meter+=s[1];model+=s[2]}}
  if(n>=days*24*.9&&meter>0)errors.push(100*(model-meter)/meter)
 }
 const size=errors.map(Math.abs).sort((a,b)=>a-b)
 return size.length?{windows:size.length,typical:size[Math.floor(size.length/2)],worst:size.at(-1)}:null
}
function weekTotals(rows,range){
 const first=hourNumber(range[0]+'T00')/24,end=hourNumber(range[1]+'T00')/24,weeks=[]
 for(let d=first;d<end;d+=7){
  const v=rows.filter(r=>r.t/24>=d&&r.t/24<d+7),hours=24*Math.min(7,end-d)
  weeks.push({day:new Date(d*86400000).toISOString().slice(0,10),n:v.length,hours,judged:v.length>=hours*.7&&hours>=96,meter:v.reduce((s,r)=>s+r.kw,0),model:v.reduce((s,r)=>s+r.model,0)})
 }
 return weeks
}
// Do weather and power line up? Correlate power with the temperature "lag" hours earlier.
function timeMatch(rows){
 const at=new Map(rows.map(r=>[r.t,r]))
 const correlation=lag=>{
  const pairs=rows.flatMap(r=>at.has(r.t-lag)?[[at.get(r.t-lag).outdoor,r.kw]]:[])
  const x=mean(pairs,p=>p[0]),y=mean(pairs,p=>p[1])
  let xy=0,xx=0,yy=0
  for(const [a,b] of pairs){xy+=(a-x)*(b-y);xx+=(a-x)**2;yy+=(b-y)**2}
  return xy/Math.sqrt(xx*yy)
 }
 const lags=Array.from({length:13},(_,i)=>({lag:i-6,r:correlation(i-6)}))
 const byHour=f=>Array.from({length:24},(_,h)=>mean(rows.filter(r=>r.hour===h),f))
 const outdoor=byHour(r=>r.outdoor),power=byHour(r=>r.kw)
 const top=a=>a.indexOf(Math.max(...a)),bottom=a=>a.indexOf(Math.min(...a))
 return {lags,best:lags.reduce((a,b)=>b.r>a.r?b:a),outdoor,power,coldest:bottom(outdoor),warmest:top(outdoor),busiest:top(power)}
}
// The plain alternative: repeat the average of the same hour and day type.
function plainAverage(learn,rows){
 const seen={}
 for(const r of learn)(seen[r.type+'/'+r.hour]??=[]).push(r.kw)
 return rows.map(r=>({...r,model:mean(seen[r.type+'/'+r.hour]??[],v=>v)??0}))
}
// Heating has no hourly record. Compare cold and warm working days instead: the
// modeled 24 rooms and two TalTech meters that are not mapped to those rooms.
function coldDays(records,meters){
 const model=new Map(records.map(r=>[new Date(r[0]*1000).toISOString().slice(0,10),{temperature:mean(r[1],v=>v),kwh:(r[3][0]+r[3][1]+r[3][2])/1000,weekday:![0,6].includes(new Date(r[0]*1000).getUTCDay())}]))
 return [null,...meters].map(meter=>{
  const days=meter?meter.flatMap(([date,kwh])=>model.get(date)?.weekday?[{temperature:model.get(date).temperature,kwh}]:[]):
   [...model].filter(([date,d])=>d.weekday&&date<'2025-06-27').map(([,d])=>d)
  const cold=days.filter(d=>d.temperature<2),warm=days.filter(d=>d.temperature>12)
  return {cold:mean(cold,d=>d.kwh),warm:mean(warm,d=>d.kwh),days:[cold.length,warm.length]}
 })
}
if(typeof module!=='undefined')module.exports={plainAverage,coldDays,fourWeekError,meterSites,meterRows,between,runningLevel,runningHours,simulateMeter,meterError,hourProfile,windowErrors,weekTotals,timeMatch}

let meterSite=0,meterMode='learned',meterWeekend=false,meterHour=14,meterWeek=-1
const meterResults=new Map()
// The field records are large, so both places that show them load the file once.
function loadUnits(root,done){
 if(typeof measuredUnits!=='undefined')return done()
 root.textContent=tr('Loading field readings…','실측 기록 불러오는 중…','実測記録を読み込み中…')
 const file=document.createElement('script')
 file.src='units.js'
 file.onload=()=>typeof measuredUnits!=='undefined'?done():file.onerror()
 file.onerror=()=>{
  file.remove()
  root.innerHTML='<button>'+tr('Retry','다시 시도','再試行')+'</button>'
  root.firstChild.onclick=()=>loadUnits(root,done)
 }
 document.head.append(file)
}
// Share of the scored hours in which the unit was on although the learned habit says off, or the reverse.
function habitGap(learn,rows){
 const habit=runningHours(learn,'learned'),level=runningLevel(learn),on=r=>r.kw>level
 const night=list=>100*mean(list.filter(r=>r.hour<6),r=>Number(on(r)))
 return {share:100*mean(rows,r=>Number(on(r)!==habit(r))),before:night(learn),after:night(rows)}
}
function meterResult(index,mode){
 const key=index+mode
 if(!meterResults.has(key)){
  const site=meterSites[index],all=meterRows(measuredUnits[site.file][1].hours)
  const learn=between(all,site.learn),test=between(all,site.test)
  const rows=simulateMeter(test,site.fit[mode],runningHours(learn,mode))
  meterResults.set(key,{site,rows,learn,all:meterError(rows),plain:meterError(plainAverage(learn,test)),
   weekday:meterError(rows.filter(r=>!r.type)),weekend:meterError(rows.filter(r=>r.type)),
   four:windowErrors(rows,28),eight:windowErrors(rows,56),weeks:weekTotals(rows,site.test),time:timeMatch(learn.concat(test)),habit:habitGap(learn,test),
   expected:(hourNumber(site.test[1]+'T00')-hourNumber(site.test[0]+'T00'))})
 }
 return meterResults.get(key)
}
// How much warmer the Milford sensor reads than Colchester in the same clock hour.
function sensorGap(){
 const [milford,colchester]=measuredUnits.map(site=>new Map(site.flatMap(p=>p.hours).map(r=>[r[0],r[2]])))
 const at=hour=>{const v=[...milford].filter(([s])=>+s.slice(-2)===hour&&colchester.has(s));return mean(v,([s,t])=>t-colchester.get(s))}
 return {night:at(1),morning:at(10)}
}
function renderMeterCheck(){
 const root=$('meterCheck')
 if(!root.dataset.ready){root.dataset.ready='yes';if(new URLSearchParams(location.search).get('meter')==='own')meterSite=2;loadUnits(root,drawMeterCheck)}
}
function drawMeterCheck(){
 const root=$('meterCheck'),names=[tr('Distribution center · Colchester','물류센터 · 콜체스터','物流センター · コルチェスター'),tr('Restaurant · Milford','식당 · 밀퍼드','レストラン · ミルフォード')]
 const modes=['office','learned','log']
 root.innerHTML='<div class="head"><h2>'+tr('How close is the model to a real meter?','실제 계량기와 비교하면 얼마나 맞나요?','実際のメーターとどれだけ合いますか？')+'</h2><div class="tabs" id="meterSites"></div></div>'+
 '<p id="mcIntro">'+tr('The heat balance used on this page runs with the outdoor temperature logged by a rooftop cooling unit, and its power is compared with that unit’s meter. It is tuned on the first weeks and scored on weeks it has not seen.','이 화면과 같은 열 계산식에 옥상 냉방기가 기록한 외기 온도를 넣고, 계산한 전력을 그 냉방기의 계량기와 비교했습니다. 앞 기간으로 맞춘 뒤, 맞출 때 쓰지 않은 기간으로 오차를 쟀습니다.','この画面と同じ熱収支式に屋上空調機が記録した外気温を入れ、計算した電力をその空調機のメーターと比べました。前の期間で調整し、調整に使っていない期間で誤差を測っています。')+'</p>'+ownFileBlock()+'<div id="meterSpan"></div>'+
 '<div class="head modeRow" id="modeRow"><b>'+tr('How do we know when the unit runs?','냉방기가 켜진 시간은 어떻게 알까요?','空調機の運転時間をどう知る？')+'</b><div class="tabs" id="meterModes"></div></div><p id="modeNote"></p>'+ownFileRow()+
 '<div id="meterStats" aria-live="polite"></div><div class="mcGrid">'+
 '<section><div class="head"><h3>'+tr('Which hours are off?','하루 중 언제 어긋나나요?','どの時間帯がずれる？')+'</h3><div class="tabs" id="meterDayType"></div></div><div class="mcKey"><span class="now">'+tr('Meter','계량기','メーター')+'</span><span class="base" id="hourModel"></span></div><div class="mcPlot" id="hourPlot"></div><input type="range" id="meterHour" min="0" max="23" aria-label="'+tr('Hour of day','시각','時刻')+'"><div class="mcTicks"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div><p class="mcRead" id="hourRead"></p><p id="habitRead"></p></section>'+
 '<section><div class="head"><h3>'+tr('Which weeks are off?','어느 주에 어긋나나요?','どの週がずれる？')+'</h3></div><div class="mcKey"><span class="over" id="weekOver"></span><span class="under" id="weekUnder"></span><span class="skip">'+tr('Too few hours','기록 부족','記録不足')+'</span></div><div class="mcPlot" id="weekPlot"></div><input type="range" id="meterWeek" min="0" aria-label="'+tr('Week','주','週')+'"><div class="mcTicks" id="weekTicks"></div><p class="mcRead" id="weekRead"></p></section></div>'+
 '<div class="mcGrid three"><section id="mcTime"></section><section id="mcSaving"></section><section id="mcMissing"></section></div>'+
 '<details><summary>'+tr('Method, data and limits','계산 방법과 자료','計算方法とデータ')+'</summary><p id="mcMethod"></p><p><a href="https://faultdetection.lbl.gov/dataset/rtu/">LBNL · Field RTU</a> · CC BY 4.0 · <a href="SOURCES.md#meter-check">'+tr('Methods','계산 방법','計算方法')+'</a></p></details>'
 const redraw=()=>drawMeterResult(names)
 tabs('meterSites',[...names,tr('Your own file','내 파일','自分のファイル')],i=>{meterSite=i;meterWeek=-1;redraw()})
 tabs('meterModes',[tr('Assume Mon–Fri 08–19','평일 08–19시로 가정','平日8〜19時と仮定'),tr('Learn from past weeks','지난 습관으로 추정','過去の運転から推定'),tr('Use the run log','실제 켜짐·꺼짐 사용','実際の入・切を使用')],i=>{meterMode=modes[i];redraw()})
 $('meterHour').oninput=e=>{meterHour=+e.target.value;redraw()}
 $('meterWeek').oninput=e=>{meterWeek=+e.target.value;redraw()}
 const pick=(plot,slider)=>{$(plot).onclick=e=>{const box=e.currentTarget.getBoundingClientRect(),n=+$(slider).max;$(slider).value=slider==='meterHour'?Math.round((e.clientX-box.left)/box.width*n):Math.floor((e.clientX-box.left)/box.width*(n+1));$(slider).oninput({target:$(slider)})}}
 pick('hourPlot','meterHour');pick('weekPlot','meterWeek')
 bindOwnFile(redraw)
 redraw()
}
function drawMeterResult(names){
 const own=meterSite===2
 const awaitingColumn=own&&ownSheet&&(ownSheet.busy||ownTrouble||ownSheet.choices.length&&ownSheet.value==='')
 const r=awaitingColumn?{}:own?ownMeter():meterResult(meterSite,meterMode),{site}=r
 const Model=own?tr('Usual pattern','평소 패턴','普段のパターン'):tr('Model','모델','モデル'),model=own?tr('pattern ','패턴 ','パターン '):tr('model ','모델 ','モデル ')
 const percent=v=>v==null?'—':Math.abs(v)<.5?'0%':Math.round(Math.abs(v))+'%'
 const word=v=>Math.abs(v)<.5?tr('same total','합계 같음','合計は同じ'):percent(v)+' '+(v>0?tr('too high','많음','多い'):tr('too low','적음','少ない'))
 // Percentages in a sentence follow from the two rounded totals beside them.
 const printed=t=>{const a=Math.round(t.model),b=Math.round(t.meter);return b?100*(a/b-1):100*(t.model/t.meter-1)}
 const kwh=v=>fmt(v)+' kWh',clockHour=h=>String(h).padStart(2,'0')+':00'
 const last=d=>new Date(Date.parse(d)-86400000).toISOString().slice(0,10)
 $('meterCheck').classList.toggle('ownView',own)
 for(const id of ['mcIntro','modeRow','modeNote'])$(id).hidden=own
 for(const id of ['ownIntro','ownFile'])$(id).hidden=!own
 $('hourModel').textContent=Model
 $('weekOver').textContent=own?tr('Pattern too high','패턴이 더 많음','パターンの方が多い'):tr('Model too high','모델이 많음','モデルが多い')
 $('weekUnder').textContent=own?tr('Pattern too low','패턴이 더 적음','パターンの方が少ない'):tr('Model too low','모델이 적음','モデルが少ない')
 if(own)drawOwnFile(r)
 $('meterCheck').classList.toggle('needsReading',!!awaitingColumn)
 if(awaitingColumn){
  active('meterSites',meterSite)
  return
 }
 active('meterSites',meterSite);active('meterModes',['office','learned','log'].indexOf(meterMode))
 $('modeNote').textContent={
  office:tr('The unit is taken to run on weekdays from 08:00 to 19:00, like the simulated building on this page.','이 화면의 모의 건물처럼 평일 08~19시에만 켜진다고 가정합니다.','この画面の模擬ビルと同じく、平日8〜19時だけ動くと仮定します。'),
  learned:tr('The unit is taken to run at the hours when it ran at least half the time in the tuning weeks.','맞춤 기간에 절반 이상 켜져 있던 요일·시각에 켜진다고 봅니다.','調整期間に半分以上動いていた曜日区分・時刻に動くとみなします。'),
  log:tr('On and off are read from the meter itself, so this shows what a separate run log could give at best.','켜짐·꺼짐을 계량기 값에서 읽습니다. 가동 기록을 따로 남겼을 때 기대할 수 있는 최선의 결과입니다.','入・切をメーターの値から読み取ります。運転記録を別に残した場合に期待できる最良の結果です。')
 }[meterMode]
 // Which days were used for tuning, which had no record, which were scored.
 const day=d=>Date.parse(d)/86400000,gap=day(site.test[0])-day(site.learn[1])
 const spans=[['fit',day(site.learn[1])-day(site.learn[0]),tr('Tuning','맞춤','調整'),site.learn],gap>0&&['none',gap,tr('No record','기록 없음','記録なし')],['score',day(site.test[1])-day(site.test[0]),tr('Scoring','비교','比較'),site.test]].filter(Boolean)
 $('meterSpan').innerHTML=spans.map(([k,n,name,range])=>'<div class="'+k+'" style="flex:'+n+'"><b>'+name+'</b> '+n+tr(' days','일','日')+(range?'<small><span>'+range[0]+'</span> <span>– '+last(range[1]).slice(last(range[1]).slice(0,4)===range[0].slice(0,4)?5:0)+'</span></small>':'')+'</div>').join('')
 const card=(label,value,note)=>'<div><small>'+label+'</small><b>'+value+'</b><small>'+note+'</small></div>'
 $('meterStats').innerHTML=card(own?tr('Pattern total','패턴의 전체 합계','パターンの合計'):tr('Whole period','전체 합계','全期間の合計'),word(printed(r.all)),tr('Meter ','계량기 ','メーター ')+fmt(r.all.meter)+' · '+model+kwh(r.all.model))+
  card(tr('Hour by hour','시간마다','1時間ごと'),tr(percent(r.all.hourly)+' off','평균 '+percent(r.all.hourly)+' 오차','平均'+percent(r.all.hourly)+'の誤差'),tr('Sum of misses ÷ metered use','어긋난 양의 합 ÷ 실측 합','ずれの合計 ÷ 実測合計'))+
  card(tr('Four-week totals','4주 합계','4週間の合計'),r.four?tr('Usually '+percent(r.four.typical)+', up to '+percent(r.four.worst),'보통 '+percent(r.four.typical)+' · 최대 '+percent(r.four.worst),'通常'+percent(r.four.typical)+' · 最大'+percent(r.four.worst)):'—',r.four?tr(r.four.windows+' overlapping periods','28일 구간 '+r.four.windows+'개','28日間の区間 '+r.four.windows+'件'):tr('Needs 28 days with few gaps','빠짐이 적은 28일 이상 필요','欠けの少ない28日以上が必要'))+
  card(tr('Hours compared','비교한 시간','比較した時間'),fmt(r.all.n)+tr(' h','시간','時間'),tr(r.expected-r.all.n+' h without a complete record','기록이 빠진 '+(r.expected-r.all.n)+'시간 제외','欠測の'+(r.expected-r.all.n)+'時間を除外'))

 // Hour of day
 tabs('meterDayType',[tr('Weekdays','평일','平日')+' '+percent(r.weekday?.hourly),tr('Weekends','주말','週末')+' '+percent(r.weekend?.hourly)],i=>{meterWeekend=!!i;drawMeterResult(names)})
 active('meterDayType',meterWeekend?1:0)
 const hours=hourProfile(r.rows,meterWeekend?1:0),both=[0,1].flatMap(k=>hourProfile(r.rows,k)),top=Math.ceil(Math.max(.5,...both.flatMap(h=>[h.meter,h.model])))
 const X=h=>(h*240/23).toFixed(1),Y=v=>(100-96*v/top).toFixed(1)
 // Hours without a reading leave a gap: unknown is not zero.
 const runs=hours.reduce((out,h,i)=>{if(h.n)hours[i-1]?.n?out.at(-1).push(h):out.push([h]);return out},[])
 const line=k=>runs.map(run=>run.map((h,i)=>(i?'L':'M')+X(h.hour)+' '+Y(h[k])).join('')).join('')
 const missed=runs.map(run=>run.map((h,i)=>(i?'L':'M')+X(h.hour)+' '+Y(h.meter)).join('')+[...run].reverse().map(h=>'L'+X(h.hour)+' '+Y(h.model)).join('')+'Z').join('')
 $('hourPlot').innerHTML='<svg viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true"><path class="grid" d="M0 52H240M0 100H240"/><path class="miss" d="'+missed+'"/><path class="base" d="'+line('model')+'"/><path class="now" d="'+line('meter')+'"/><path class="at" d="M'+X(meterHour)+' 0V100"/></svg><small>'+top+' kW</small>'
 $('meterHour').value=meterHour
 const h=hours[meterHour]
 $('hourRead').innerHTML='<b>'+clockHour(meterHour)+'</b> '+(h.n?tr('Meter ','계량기 ','メーター ')+h.meter.toFixed(1)+'\u00a0kW · '+model+h.model.toFixed(1)+'\u00a0kW · '+tr('usual miss ','평소 오차 ','通常の誤差 ')+h.error.toFixed(1)+'\u00a0kW':tr('No reading at this hour.','이 시각의 기록이 없습니다.','この時刻の記録はありません。'))
 $('meterHour').setAttribute('aria-valuetext',$('hourRead').textContent)
 const habit=r.habit,overnight=habit?.after-habit?.before>30,off=hours.filter(x=>x.n).reduce((a,b)=>b.error>(a?.error??-1)?b:a,null)
 $('habitRead').textContent=own?off?tr('The largest usual miss is at '+clockHour(off.hour)+', '+off.error.toFixed(1)+' kW.','평소 오차가 가장 큰 시각은 '+clockHour(off.hour)+'로 '+off.error.toFixed(1)+' kW입니다.','通常の誤差が最も大きいのは'+clockHour(off.hour)+'で'+off.error.toFixed(1)+' kWです。'):'':tr('In '+percent(habit.share)+' of the scored hours the unit was not doing what it did in the tuning weeks.','비교 기간의 '+percent(habit.share)+'는 맞춤 기간의 습관과 켜짐·꺼짐이 달랐습니다.','比較期間の'+percent(habit.share)+'は、調整期間の習慣と入・切が違いました。')+(overnight?' '+tr('Between 00:00 and 06:00 it ran '+percent(habit.before)+' of the time before and '+percent(habit.after)+' after.','새벽 0~6시에 켜져 있던 비율이 '+percent(habit.before)+'에서 '+percent(habit.after)+'로 늘었습니다.','0〜6時に動いていた割合が'+percent(habit.before)+'から'+percent(habit.after)+'に増えました。'):'')

 // Week by week
 const weeks=r.weeks,errors=weeks.map(w=>w.judged&&w.meter?100*(w.model/w.meter-1):null)
 const bound=Math.ceil(Math.max(20,...errors.map(e=>Math.abs(e??0)))/10)*10
 if(meterWeek<0||meterWeek>=weeks.length)meterWeek=errors.reduce((a,e,i)=>Math.abs(e??0)>Math.abs(errors[a]??0)?i:a,0)
 $('weekPlot').innerHTML='<svg viewBox="0 0 '+weeks.length+' 100" preserveAspectRatio="none" aria-hidden="true"><rect class="pick" x="'+meterWeek+'" width="1" height="100"/>'+errors.map((e,i)=>e==null?'<rect class="skip" x="'+(i+.15)+'" y="46" width=".7" height="8"/>':'<rect class="'+(e>0?'over':'under')+'" x="'+(i+.15)+'" y="'+(e>0?50-48*e/bound:50)+'" width=".7" height="'+Math.max(1,48*Math.abs(e)/bound)+'"/>').join('')+'<path class="zero" d="M0 50H'+weeks.length+'"/></svg><small>+'+bound+'%</small><small class="low">−'+bound+'%</small>'
 const slider=$('meterWeek');slider.max=weeks.length-1;slider.value=meterWeek
 const dayName=d=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'short',day:'numeric'}).format(Date.parse(d))
 $('weekTicks').innerHTML='<span>'+dayName(weeks[0].day)+'</span><span>'+dayName(weeks[weeks.length>>1].day)+'</span><span>'+dayName(weeks.at(-1).day)+'</span>'
 const w=weeks[meterWeek]
 $('weekRead').innerHTML='<b>'+tr('Week of '+dayName(w.day),dayName(w.day)+' 주',dayName(w.day)+'の週')+'</b> '+(errors[meterWeek]==null?tr('Only '+w.n+' hours recorded, so it is not judged.',w.n+'시간만 기록되어 판단하지 않습니다.',w.n+'時間しか記録がなく、判断しません。'):tr('Meter ','계량기 ','メーター ')+fmt(w.meter)+' · '+model+kwh(w.model)+' · '+word(printed(w)))
 slider.setAttribute('aria-valuetext',$('weekRead').textContent)

 if(own)return drawOwnNotes(r,percent,[0,1].map(i=>percent(meterResult(i,'learned').plain.hourly)))

 // Clock check
 const {time}=r,scaled=a=>{const lo=Math.min(...a),hi=Math.max(...a);return a.map((v,i)=>(i?'L':'M')+X(i)+' '+(96-90*(v-lo)/(hi-lo)).toFixed(1)).join('')}
 const mark=h=>'<path class="at" d="M'+X(h)+' 0V100"/>'
 const gapText=site.file===0?(g=>tr('Its outdoor sensor reads '+g.night.toFixed(1)+' °C above Colchester at night but '+g.morning.toFixed(1)+' °C above at 10:00. Check whether it sits in morning sun.','이곳의 외기 온도계는 콜체스터보다 밤에 '+g.night.toFixed(1)+' °C, 오전 10시에는 '+g.morning.toFixed(1)+' °C 높습니다. 오전 햇빛을 받는 자리인지 확인할 만합니다.','ここの外気温計はコルチェスターより夜は'+g.night.toFixed(1)+' °C、午前10時は'+g.morning.toFixed(1)+' °C高く、朝日が当たる位置か確認する価値があります。'))(sensorGap()):tr('No sign of a clock shift. Running hours shape the load more than weather does.','시계가 밀린 흔적은 없습니다. 전력은 날씨보다 켜진 시간에 더 좌우됩니다.','時計のずれは見られません。電力は天気より運転時間に左右されます。')
 $('mcTime').innerHTML='<h3>'+tr('Do weather and power line up in time?','날씨와 전력의 시각이 맞나요?','気象と電力の時刻は合う？')+'</h3><div class="mcKey"><span class="now">'+tr('Metered power','실측 전력','実測電力')+'</span><span class="cold">'+tr('Outdoor temperature','외기 온도','外気温')+'</span></div><div class="mcPlot short"><svg viewBox="0 0 240 100" preserveAspectRatio="none" aria-hidden="true">'+mark(time.warmest)+mark(time.busiest)+'<path class="temp" d="'+scaled(time.outdoor)+'"/><path class="now" d="'+scaled(time.power)+'"/></svg></div><div class="mcTicks"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>'+
  '<p>'+tr('Coldest at '+clockHour(time.coldest)+', warmest at '+clockHour(time.warmest)+', highest power at '+clockHour(time.busiest)+'. Power follows temperature loosely: the best correlation is '+time.best.r.toFixed(2)+(time.best.lag>0?', with the temperature '+time.best.lag+' hours earlier.':'.'),'가장 추운 시각 '+time.coldest+'시, 가장 더운 시각 '+time.warmest+'시, 전력이 가장 큰 시각 '+time.busiest+'시. 전력은 기온을 느슨하게 따릅니다. 상관계수가 '+(time.best.lag>0?time.best.lag+'시간 전 기온과 비교할 때 ':'')+'최대 '+time.best.r.toFixed(2)+'입니다.','最も寒いのは'+time.coldest+'時、最も暑いのは'+time.warmest+'時、電力の最大は'+time.busiest+'時。電力と気温の連動は弱く、相関係数は'+(time.best.lag>0?time.best.lag+'時間前の気温と比べて':'')+'最大'+time.best.r.toFixed(2)+'です。')+' '+gapText+'</p>'

 // Savings next to the error
 const year=yearElectricity(recordedYear(seasonData.records),3,3.5),saving=100*year.saved/year.reference
 const rows=[[tr('4 weeks, usual','4주 합계 · 보통','4週間 · 通常'),r.four.typical],[tr('4 weeks, worst','4주 합계 · 최대','4週間 · 最大'),r.four.worst],[tr('8 weeks, worst','8주 합계 · 최대','8週間 · 最大'),r.eight?.worst]]
 const scale=Math.max(saving,...rows.map(x=>x[1]??0))*1.05
 const eight=r.eight&&r.eight.worst<saving,four=r.four.worst<saving
 const verdict=four?tr('Four metered weeks are enough: the error stays below the saving.','4주만 재도 오차가 절감률보다 작습니다.','4週間の計測で誤差が削減率を下回ります。'):eight?tr('Eight metered weeks are enough: the error stays below the saving.','8주를 재면 오차가 절감률보다 작아집니다.','8週間計測すれば誤差が削減率を下回ります。'):tr('The error is larger than the saving. With this model as the baseline, a meter could not confirm it.','오차가 절감률보다 큽니다. 이 모델을 기준으로 삼으면 계량기로 절감을 확인할 수 없습니다.','誤差が削減率より大きく、このモデルを基準にするとメーターで削減を確認できません。')
 $('mcSaving').innerHTML='<h3>'+tr('Could a meter confirm the '+saving.toFixed(1)+'% saving?','계산한 절감 '+saving.toFixed(1)+'%를 계량기로 확인할 수 있나요?','計算した'+saving.toFixed(1)+'%の削減をメーターで確認できる？')+'</h3><div class="mcBars">'+rows.map(([name,v])=>'<span>'+name+'</span><div><i class="'+(v>saving?'over':'fine')+'" style="width:'+(v==null?0:100*v/scale)+'%"></i><u style="left:'+100*saving/scale+'%"></u></div><b>'+(v==null?'—':percent(v))+'</b>').join('')+'</div><p class="mcKey"><span class="limit">'+tr('Calculated yearly saving','계산한 연간 절감','計算上の年間削減')+' '+saving.toFixed(1)+'%</span></p><p><b>'+verdict+'</b> '+(meterMode==='log'?tr('Keep an on/off log of the unit before changing its control.','제어를 바꾸기 전부터 설비의 켜짐·꺼짐을 기록해 두세요.','制御を変える前から設備の入・切を記録しておきましょう。'):tr('Choose the run log above to see how much a simple on/off record helps.','위에서 ‘실제 켜짐·꺼짐 사용’을 고르면 가동 기록만으로 얼마나 나아지는지 볼 수 있습니다.','上で「実際の入・切を使用」を選ぶと、運転記録だけでどれだけ改善するかが分かります。'))+'</p>'

 // What these records cannot answer
 const cold=coldDays(seasonData.records,seasonData.meters),heatShare=Math.round(100*recordedYear(seasonData.records).active.heat/3/year.used)
 $('mcMissing').innerHTML='<h3>'+tr('What stays unchecked','확인하지 못한 것','確認できなかったこと')+'</h3><p><b>'+tr('Heating','난방','暖房')+'</b> '+tr(heatShare+'% of the modeled year is heating, but these records cover summer only. On cold days the modeled rooms use '+(cold[0].cold/cold[0].warm).toFixed(1)+' times as much as on warm days. Two TalTech meters show no such rise.','모델에서는 1년 전력의 '+heatShare+'%가 난방인데 이 기록은 여름뿐입니다. 모델은 추운 날 전력이 따뜻한 날의 '+(cold[0].cold/cold[0].warm).toFixed(1)+'배지만, 탈린공대 계량기 두 대에는 그런 증가가 없습니다.','モデルでは年間電力の'+heatShare+'%が暖房ですが、この記録は夏だけです。モデルは寒い日の電力が暖かい日の'+(cold[0].cold/cold[0].warm).toFixed(1)+'倍ですが、TalTechのメーター2台にそのような増加はありません。')+'</p><table><thead><tr><th scope="col">'+tr('kWh a weekday','평일 하루 kWh','平日1日 kWh')+'</th><th scope="col">&lt; 2 °C</th><th scope="col">&gt; 12 °C</th></tr></thead><tbody>'+cold.map((c,i)=>'<tr><th scope="row">'+[tr('Model · 24 rooms','모델 · 24개 방','モデル · 24室'),tr('Meter A','계량기 A','メーターA'),tr('Meter B','계량기 B','メーターB')][i]+'</th><td>'+fmt(c.cold)+'</td><td>'+fmt(c.warm)+'</td></tr>').join('')+'</tbody></table><p><b>'+tr('Occupancy','재실','在室')+'</b> '+tr('Neither site logged people.','두 곳 모두 사람 수 기록이 없습니다.','どちらにも人数の記録がありません。')+' <b>'+tr('Lighting','조명','照明')+'</b> '+tr('No meter covers lights alone.','조명만 잰 계량기가 없습니다.','照明だけを測ったメーターがありません。')+'</p>'
 const q=site.fit[meterMode]
 $('mcMethod').textContent=tr('Unknown building values were fitted by least squares on the tuning weeks: area '+q.area.toFixed(0)+' m², gains '+q.on.toFixed(0)+' W/m² while on, '+q.ach.toFixed(1)+' air changes an hour, setpoint '+q.set.toFixed(1)+' °C, fan '+q.fan.toFixed(1)+' kW. They are effective values, not survey data. Cooling COP is 3.5 and sunlight is not included. The unit counts as running above a tenth of its near-peak power. Repeating the average of the same hour and day type, with no heat balance at all, gives an hourly error of '+percent(r.plain.hourly)+'. Hours with gaps in the source are left out.','건물 정보가 없어 앞 기간의 최소제곱으로 값을 맞췄습니다. 면적 '+q.area.toFixed(0)+' m², 켜진 동안의 내부 발열 '+q.on.toFixed(0)+' W/m², 시간당 환기 '+q.ach.toFixed(1)+'회, 설정 온도 '+q.set.toFixed(1)+' °C, 송풍기 '+q.fan.toFixed(1)+' kW입니다. 계산에 맞는 값일 뿐 실제 도면이나 설정이 아닙니다. 냉방 성능계수는 3.5이고 일사는 넣지 않았습니다. 최대에 가까운 전력의 10%를 넘으면 켜진 것으로 봅니다. 열 계산 없이 같은 요일·시각의 평균만 되풀이해도 시간별 오차는 '+percent(r.plain.hourly)+'입니다. 원본 기록이 빠진 시간은 제외했습니다.','建物情報がないため、前の期間の最小二乗で値を合わせました。面積'+q.area.toFixed(0)+' m²、運転中の内部発熱'+q.on.toFixed(0)+' W/m²、毎時換気'+q.ach.toFixed(1)+'回、設定温度'+q.set.toFixed(1)+' °C、送風機'+q.fan.toFixed(1)+' kWです。計算に合う値で、実際の図面や設定ではありません。冷房COPは3.5、日射は含みません。最大付近の電力の10%を超えると運転中とみなします。熱計算をせず同じ曜日区分・時刻の平均を繰り返しても、1時間ごとの誤差は'+percent(r.plain.hourly)+'です。原記録が欠けた時間は除きました。')
}
