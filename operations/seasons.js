'use strict'
let yearMonth=0, weekdays=true, meterIndex=0
const checkPanels=['meterCheck','validation','external','calendarReview']
let checkIndex=0
// The yearly figure first, then one accuracy check at a time.
function showYear(){
 if(!$('seasons')){
  $('year').innerHTML='<article id="seasons"></article><div class="head checkHead"><h2>'+tr('How far can you trust these numbers?','이 숫자를 얼마나 믿을 수 있나요?','この数字はどこまで信頼できる？')+'</h2><div class="tabs" id="checks"></div></div>'+checkPanels.map(id=>'<article id="'+id+'" hidden></article>').join('')
  tabs('checks',[tr('Model vs meter','모델과 계량기','モデルとメーター'),tr('Daily forecast','하루 예측','日別予測'),tr('Other buildings','다른 건물','他の建物'),tr('Weekends & holidays','주말·공휴일','週末・祝日')],i=>showCheck(checkPanels[i]))
  drawYear();validateMeter();crossCheck();renderCalendar()
  window.addEventListener('hashchange',()=>{if(annual)openCheckHash()})
 }
 if(!openCheckHash())showCheck(checkPanels[checkIndex])
}
function openCheckHash(){
 const id=location.hash.slice(1)
 if(!checkPanels.includes(id))return false
 showCheck(id)
 requestAnimationFrame(()=>$(id).scrollIntoView({block:'start'}))
 return true
}
function showCheck(id){
 checkIndex=checkPanels.indexOf(id)
 checkPanels.forEach(k=>{$(k).hidden=k!==id})
 active('checks',checkIndex)
 if(id==='meterCheck')renderMeterCheck()
}
function drawYear(){
 const rows=seasonData.records.map((row,index)=>{
  const date=new Date(row[0]*1000),weekday=date.getUTCDay()
  const month=date.getUTCMonth()
  return {index,month,date:date.toISOString().slice(0,10),enabled:!weekdays||weekday!==0&&weekday!==6,temperature:row[1].reduce((a,b)=>a+b)/12,parts:row[3].map(v=>v/1000)}
 })
 const monthName=i=>new Intl.DateTimeFormat(lang,{timeZone:'UTC',month:'short'}).format(Date.UTC(2025,i,1))
 const aggregate=list=>{
  const parts=Array.from({length:6},(_,i)=>list.reduce((s,r)=>s+r.parts[i],0))
  const total=parts[0]+parts[1]+parts[2],base=parts[3]+parts[4]+parts[5]
  return {parts,total,base,n:list.length,rows:list}
 }
 const selected=rows.filter(r=>r.enabled)
 const months=Array.from({length:12},(_,i)=>aggregate(selected.filter(r=>r.month===i)))
 const annualResult=aggregate(selected)
 const sum=annualResult.total,baseline=annualResult.base
 const unit=' kWh'
 const labels=[tr('Lights','조명','照明'),tr('Heating','난방','暖房'),tr('Cooling','냉방','冷房')]
 const chips=['lights','heat','cool'].map((k,i)=>'<span><i class="dot '+k+'"></i>'+labels[i]+'</span>').join('')
 const max=Math.max(...months.flatMap(m=>[m.total,m.base]))
 const bars=months.map(({parts,total,base},i)=>{
  const label=monthName(i)+' '+fmt(total)+unit
  return '<button aria-label="'+label+'" title="'+label+'"><small>'+fmt(total)+'</small><span class="tower">'+['lights','heat','cool'].map((k,j)=>'<i class="'+k+'" style="height:'+parts[j]/max*96+'%"></i>').join('')+'<u style="bottom:'+base/max*96+'%"></u></span>'+monthName(i)+'</button>'
 }).join('')
 const weatherTitle=tr('Month by month in the 2025 weather','2025년 날씨로 계산한 월별 전력량','2025年の気象で計算した月別電力量')
 const assumptions=tr('24 modeled rooms, 08:00–19:00. Recorded air temperature and sunshine duration drive a fixed workday. Heating and cooling COP 3.0 / 3.5. Each morning starts at 21 °C. Weekdays include holidays. Night and unselected days are excluded. Settings on the day tab do not change this comparison.','24실의 08~19시를 계산합니다. 실제 기온과 일조 시간에 동일한 모의 일정을 적용합니다. 난방·냉방 성능계수는 3.0과 3.5, 매일 08시 초기 온도는 21°C입니다. 평일에는 공휴일도 포함합니다. 야간과 제외한 날은 합산하지 않습니다. 하루 분석 설정과 독립된 비교입니다.','24室の8〜19時の試算です。気温と日照時間は観測値、予定は毎日同じです。暖房・冷房COPは3.0と3.5、毎朝21°Cから開始します。平日には祝日を含みます。夜間・対象外の日と日別設定は計算に含みません。')
 const saved=baseline-sum
 $('seasons').innerHTML='<div class="yearHead"><h2>'+weatherTitle+'</h2><div class="tabs" id="schedule"></div></div>'+
 '<p class="hint">'+tr('Weather recorded at Tallinn-Harku, the same simulated workday every day. Select a month, then replay one of its days in 3D with the default rules.','탈린 하르쿠 관측 날씨에 매일 같은 모의 일정을 적용했습니다. 월을 고르면 그달의 하루를 기본 제어로 3D 재생할 수 있습니다.','タリン・ハルクの観測気象に毎日同じ模擬予定を当てはめました。月を選ぶと、その月の1日を初期の制御で3D再生できます。')+'</p><div class="yearSum"><div><small>'+tr('Simulated electricity','모의 소비 전력량','消費電力量の試算')+' · '+selected.length+tr(' days','일','日')+'</small><b>'+fmt(sum)+unit+'</b></div><div><small>'+tr('Booking hours','예약 시간 점등','予約時点灯')+'</small><b>'+fmt(baseline)+unit+'</b></div><div><small>'+tr('Estimated reduction','예상 절감량','削減試算')+'</small><b>'+fmt(saved)+unit+' · '+(100*saved/baseline).toFixed(1)+'%</b></div></div>'+
 '<div class="yearKey">'+chips+'<span>━ '+tr('Booking hours','예약 시간 점등','予約時点灯')+'</span></div><div id="months">'+bars+'</div><div id="monthInfo"></div>'+
 '<details><summary>'+tr('Weather source and assumptions','자료 출처와 계산 조건','気象データと試算条件')+'</summary><p>'+assumptions+'</p><a href="https://www.ilmateenistus.ee/kliima/ajaloolised-ilmaandmed/">Keskkonnaagentuur · Tallinn-Harku</a> · <a href="SOURCES.md">'+tr('Methods','계산 방법','計算方法')+'</a></details>'
 tabs('schedule',[tr('Mon–Fri','월~금','月〜金'),tr('All days','매일','毎日')],i=>{weekdays=!i;drawYear()})
 active('schedule',weekdays?0:1)
  Array.from($('months').children).forEach((b,i)=>b.onclick=()=>select(i))
 select(yearMonth)
 function select(i){
  yearMonth=i
  Array.from($('months').children).forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  const m=months[i]
  const hottest=m.rows.reduce((a,b)=>a.temperature>b.temperature?a:b)
  const coldest=m.rows.reduce((a,b)=>a.temperature<b.temperature?a:b)
  const highest=m.rows.reduce((a,b)=>a.parts.slice(0,3).reduce((x,y)=>x+y)>b.parts.slice(0,3).reduce((x,y)=>x+y)?a:b)
  const period=monthName(i)+' · '+m.n+tr(' days','일','日')
  $('monthInfo').innerHTML='<div><b>'+period+'　'+fmt(m.total)+unit+'</b><div class="yearKey">'+labels.map((n,j)=>'<span>'+n+' '+fmt(m.parts[j])+'</span>').join('')+'</div><small>'+tr('Daytime means','주간 평균 기온 범위','昼間の平均気温の範囲')+' '+coldest.temperature.toFixed(1)+' – '+hottest.temperature.toFixed(1)+' °C</small></div>'+
   '<div class="dateReplay"><label>'+tr('Day to replay','재생할 날짜','再生日')+' <select id="archiveDate">'+m.rows.map(row=>'<option value="'+row.index+'">'+row.date+'</option>').join('')+'</select></label><button id="openDate">'+tr('Replay in 3D →','3D로 재생 →','3Dで再生 →')+'</button><small id="sampleUse"></small></div>'
  $('archiveDate').value=highest.index
  const show=()=>{
   const sample=rows[+$('archiveDate').value]
   $('sampleUse').textContent=sample.temperature.toFixed(1)+' °C · '+sample.parts.slice(0,3).reduce((a,b)=>a+b).toFixed(2)+unit+' · '+tr('default settings','기본값 기준','初期設定')
  }
  $('archiveDate').onchange=show;show()
  $('openDate').disabled=loading
  $('openDate').onclick=()=>{
   if(loading)return
   stop();task=0;weatherError=false
   policy={...defaults(),forecast:observedDay(seasonData.records[+$('archiveDate').value])}
   for(const [key] of rules)$(key).checked=policy[key]
   $('heatingCOP').value=3;$('coolingCOP').value=3.5
   layer=4;t=0;stack=false;room=rooms.find(r=>r.id===52);map.reset();setText('zoom','＋')
   run=day(policy);mode(0);$('desk').scrollIntoView({block:'start'})
   $('play').click()
  }
 }
}
let laterOnly=0,groupIndex=0
const maeAt=(data,key)=>data.reduce((v,row)=>v+Math.abs(row[1]-row[key]),0)/data.length
function validateMeter(){
 const start=['2024-07-01','2025-01-01','2025-04-01'][laterOnly],count=[365,181,91][laterOnly]
 const data=seasonData.meters[meterIndex].filter(row=>row[0]>=start)
 const n=data.length,mae=maeAt(data,2),base=maeAt(data,3),previous=maeAt(data,4)
 const wape=100*mae*n/data.reduce((sum,r)=>sum+r[1],0)
 const change=(1-mae/previous)*100
 const prior=tr('Weather match','기상 유사일','気象類似日')
 const current=tr('Adaptive','적응형 예측','適応予測')
 const weekly=tr('Last week','전주 같은 요일','前週同曜日')
 const measured=tr('Measured','실측','実測')
 const bars=[[current,mae,'#007668'],[prior,previous,'#aa5c29'],[weekly,base,'#58718a']].map(([label,val,col])=>
  '<div class="errorRow"><span>'+label+'</span><div><i style="background:'+col+';width:'+100*val/Math.max(mae,previous,base)+'%"></i></div><b>'+val.toFixed(1)+' kWh</b></div>').join('')
 const lim=tr('These TalTech meters have no verified link to the 24 rooms. Their readings cannot confirm simulated savings.','탈린공대 계량기와 24개 공간의 연결 관계가 확인되지 않아 모의 절감량 검증에는 사용할 수 없습니다.','TalTechのメーターと24室の対応が未確認のため、試算した削減量の検証には使えません。')
 const note=tr('Use readings through two days earlier. Switch to weekday demand only when past errors fall by over 20%. Blend with recent days of the same type only if their prior error is below 110% of the recent-demand error. With fewer than four comparisons, use a median adjustment. WAPE divides total absolute error by total measured use.', '이틀 전까지의 자료로 예측합니다. 요일 기준은 과거 오차가 20% 넘게 줄 때 선택합니다. 최근 평일·주말별 보정값의 오차가 최근 사용량 방식의 110% 미만이면 두 추정치를 섞습니다. 비교 주가 4개 미만이면 중앙값으로 보정합니다. WAPE는 절대오차 합계를 실측량 합계로 나눈 비율입니다.', '前々日までの記録を使います。曜日別の誤差が20%を超えて減る場合のみ曜日別を選択します。直近の平日・週末別の補正値は、過去の誤差が直近需要方式の110%未満の場合に組み合わせます。比較が4週未満なら中央値で補正します。WAPEは絶対誤差合計を実測合計で割った値です。')
 const items=[tr('Largest error','최대 오차','最大誤差'),tr('Most improved','가장 개선된 날','最も改善した日'),tr('Most regressed','가장 악화된 날','最も悪化した日')]
 const description=tr('Daily mean absolute error · lower is better','하루 사용량의 평균 절대오차 · 낮을수록 정확','日別の平均絶対誤差 · 小さいほど正確')
 const area=$('validation')
 area.innerHTML='<div class="yearHead"><h2>'+tr('Daily demand · TalTech','일별 전력 예측 검증 · 탈린공대','日別電力の予測検証 · TalTech')+'</h2><div class="tabs" id="meters"></div></div>'+
 '<p class="hint">'+lim+'</p><div class="yearHead rangeHead"><small>'+description+'</small><div class="tabs" id="periods"></div></div>'+
 '<div class="errorBox"><div class="score"><small>'+tr('vs weather match','기상 유사일 대비 오차','気象類似日との誤差比較')+'</small><strong>'+Math.abs(change).toFixed(1)+'% '+(change>=0?tr('lower','감소','減少'):tr('higher','증가','増加'))+'</strong><small>WAPE '+wape.toFixed(1)+'% · '+n+'/'+count+tr(' days','일','日')+'</small></div><div>'+bars+'</div></div>'+
 '<div class="quick">'+items.map((name,i)=>'<button id="'+['worst','bestGain','setback'][i]+'">'+name+' →</button>').join('')+'</div>'+
 '<div id="meterRead"></div><svg id="meterPlot" viewBox="0 0 900 120" preserveAspectRatio="none" aria-hidden="true"></svg>'+
 '<input id="meterSeek" type="range" min="0" max="'+(count-1)+'" aria-label="'+tr('Scored date','검증 날짜','検証日')+'">'+
 '<div class="yearHead meterAxis"><small>'+start.slice(0,7)+'</small><small>'+tr('Gray · unscored','회색은 비교 제외일','灰色は対象外')+'</small><small>2025-06</small></div>'+
 '<div id="explainDay"></div><details class="forecastNotes"><summary>'+tr('Model, missing days and limits','예측 방식과 제외 기준','予測方法・除外条件')+'</summary><p>'+note+'</p><a href="SOURCES.md">SmartlivingEPC · CC BY 4.0</a></details>'
 function buttons(id,labels,index,select){
  tabs(id,labels,i=>{
   if(i!==index){select(i);validateMeter();$(id).children[i].focus({preventScroll:true})}
  })
  active(id,index)
 }
 buttons('meters',['A · 3328','B · 0659'],meterIndex,i=>meterIndex=i)
 buttons('periods',[tr('12 months','12개월','12か月'),tr('Jan–Jun 25','25년 1~6월','25年1〜6月'),tr('Apr–Jun 25','25년 4~6월','25年4〜6月')],laterOnly,i=>laterOnly=i)
 $('validation').querySelector('.score strong').classList.toggle('regressed',change<0)
 const dates=data.map(r=>(Date.parse(r[0])-Date.parse(start))/86400000)
 const good=new Set(dates)
 const max=Math.max(...data.flatMap(r=>[r[1],r[2]]))
 const x=day=>day*900/(count-1)
 const y=val=>114-107*val/max
 let shapes=''
 for(let day=0;day<count;day++){
  if(!good.has(day))shapes+='<rect x="'+x(day-.5)+'" width="'+x(1)+'" height="120" fill="#dae4ea" opacity=".72"/>'
 }
 const colors=['#006e62','#b04c10']
 for(const key of [1,2]){
  const path=data.map((r,i)=>(dates[i]===dates[i-1]+1?'L':'M')+x(dates[i]).toFixed(2)+' '+y(r[key]).toFixed(2)).join('')
  shapes+='<path d="'+path+'" fill="none" stroke="'+colors[key-1]+'" stroke-width="1.65" vector-effect="non-scaling-stroke"/>'
  data.forEach((r,i)=>{
   if(dates[i]!==dates[i-1]+1&&dates[i]+1!==dates[i+1])shapes+='<circle cx="'+x(dates[i])+'" cy="'+y(r[key])+'" r="2.6" fill="'+colors[key-1]+'"/>'
  })
 }
 $('meterPlot').innerHTML=shapes+'<path id="meterCursor" stroke="#193e5a" stroke-width="1.4" vector-effect="non-scaling-stroke"/>'+colors.map(c=>'<ellipse rx="4" ry="4" fill="'+c+'" stroke="white"/>').join('')
 const read=i=>{
  const d=data[i]
  const f=k=>d[k].toFixed(1)
  const delta=d[2]-d[1]
  const signed=(delta>0?'+':'')+delta.toFixed(1)
  const chosen=[tr('Recent demand','최근 사용량','直近の需要'),tr('Weekday pattern','요일 패턴','曜日パターン'),tr('Limited history · blend','이력 부족 · 혼합','履歴不足 · 混合')][d[5]]
  const adjust=['',tr(' · median',' · 중앙값 보정','・中央値補正'),tr(' · recent blend',' · 최근값 보정','・直近補正')][d[7]]
  const support=tr('Weeks compared','비교한 주','比較週数')+' '+d[6]+'/8'
  $('meterRead').innerHTML='<b>'+d[0]+'</b><span class="good">● '+measured+' '+f(1)+'</span><span class="caution">● '+tr('Forecast','예측','予測')+' '+f(2)+'</span><b>Δ '+signed+' kWh</b>'
  $('explainDay').innerHTML='<span>'+prior+' <b>'+f(4)+'</b></span><span>'+weekly+' <b>'+f(3)+'</b> kWh</span><b>'+chosen+adjust+' · '+support+'</b>'
  const seek=$('meterSeek')
  seek.value=dates[i];seek.dataset.index=i
  seek.setAttribute('aria-valuetext',d[0]+' · '+measured+' '+f(1)+' kWh · '+tr('Forecast','예측','予測')+' '+f(2)+' kWh')
  $('meterCursor').setAttribute('d','M'+x(dates[i])+' 0v120')
  $('meterPlot').querySelectorAll('ellipse').forEach((dot,k)=>{
   dot.setAttribute('cx',x(dates[i]))
   dot.setAttribute('cy',y(d[k+1]))
   dot.setAttribute('rx',Math.max(2,4000/($('meterPlot').clientWidth||900)))
  })
 }
 const nearest=day=>dates.reduce((i,v,j)=>Math.abs(day-v)<Math.abs(day-dates[i])?j:i,0)
 $('meterSeek').oninput=e=>read(nearest(+e.target.value))
 $('meterSeek').onkeydown=e=>{
  const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]
  if(step){e.preventDefault();read(Math.min(n-1,Math.max(0,+e.target.dataset.index+step)))}
 }
 $('meterPlot').onclick=e=>{
  const rect=e.currentTarget.getBoundingClientRect()
  const day=(e.clientX-rect.left)*(count-1)/rect.width
  read(nearest(day))
 }
 const biggest=score=>data.reduce((i,r,j)=>score(r)>score(data[i])?j:i,0)
 const error=r=>Math.abs(r[2]-r[1])
 const gain=r=>Math.abs(r[4]-r[1])-error(r)
 $('worst').onclick=()=>read(biggest(error))
 $('bestGain').onclick=()=>read(biggest(gain))
 $('setback').onclick=()=>read(biggest(r=>-gain(r)))
 read(biggest(gain))
}
function crossCheck(){
 const all=buildingChecks.all
 const labels=[tr('All buildings','전체 건물','全建物'),tr('Offices','사무실','オフィス'),tr('Education','교육시설','教育施設'),tr('Other','기타','その他'),tr('Portugal','포르투갈','ポルトガル')]
 const title=tr('Does this work elsewhere?','다른 곳에서도 예측 오차가 줄었을까요?','他の施設でも誤差は減ったか')
 const source=tr('Counts compare errors with the same day last week. All groups use the same rule. Each series has equal weight. At least 180 dates with a valid prior week are required.','전주 같은 요일 기준보다 오차가 줄거나 늘어난 대상 수입니다. 전주와 비교 가능한 날짜가 180일 이상인 대상만 포함해 각각 같은 비중으로 평균을 냈습니다.','前週同曜日を使う場合と比べて誤差が減った件数と増えた件数です。前週と比較できる日が180日以上の系列を等しく重み付けして集計しました。')
 $('external').innerHTML='<div class="yearHead"><h2>'+title+'</h2><div id="groups" class="tabs"></div></div><div id="cohort" aria-live="polite"></div><small>'+source+'</small> <a href="SOURCES.md">'+tr('Data and methods','자료와 계산 방법','出典・計算方法')+'</a>'
 const render=index=>{
  groupIndex=index
  active('groups',index)
  const clients=index===4
  const group=[all,buildingChecks.office,buildingChecks.education,buildingChecks.other,clientChecks][index]
  const count=clients?group.clients:group.buildings
  const dataset=clients?'UCI · 2014':'BDG2 · 2017'
  const unit=clients?tr('clients','고객','契約者'):tr('buildings','건물','建物')
  const rate=(group.lower/count*100).toFixed(1)
  const ties=count-group.lower-group.higher
  const tieText=ties?'<b>'+tr('Tied','동일','同じ')+' '+ties+'</b>':''
  const heading=tr('Mean WAPE · prior week → adaptive','평균 WAPE · 전주 기준 → 적응형 예측','平均WAPE · 前週基準 → 適応予測')
  const countDays=fmt(group.days)+tr(' paired days','건 비교','件の比較')
  $('cohort').innerHTML='<div><small>'+dataset+' · '+unit+' '+fmt(count)+' · '+countDays+'</small>'+
   '<div class="winBar" aria-hidden="true"><i style="width:'+rate+'%"></i>'+(ties?'<i style="background:#91a4b5;width:'+100*ties/count+'%"></i>':'')+'</div><div class="yearHead"><b class="good">'+tr('Lower error','오차 감소','誤差減少')+' '+fmt(group.lower)+'</b><b class="caution">'+tr('Higher','증가','増加')+' '+fmt(group.higher)+'</b>'+tieText+'</div></div>'+
   '<div><small>'+heading+'</small><strong>'+group.baseline.toFixed(2)+'% → '+group.model.toFixed(2)+'%</strong></div>'
 }
 tabs('groups',labels,render);render(groupIndex)
}
