'use strict'
let yearMonth=0, weekdays=true, meterIndex=0
function showYear(){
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
 const weatherTitle=tr('2025 · Tallinn-Harku observations','2025년 탈린 하르쿠 관측 기록','2025年 タリン・ハルク観測記録')
 const assumptions=tr('24 modeled rooms, 08:00–19:00. Recorded air temperature and sunshine duration drive a fixed workday. Heating and cooling COP 3.0 / 3.5. Each morning starts at 21 °C. Weekdays include holidays. Night and unselected days are excluded. Settings on the day tab do not change this comparison.','24실의 08~19시를 계산합니다. 실제 기온과 일조 시간에 동일한 모의 일정을 적용합니다. 난방·냉방 성능계수는 3.0과 3.5, 매일 08시 초기 온도는 21°C입니다. 평일에는 공휴일도 포함합니다. 야간과 제외한 날은 합산하지 않습니다. 하루 분석 설정과 독립된 비교입니다.','24室の8〜19時の試算です。気温と日照時間は観測値、予定は毎日同じです。暖房・冷房COPは3.0と3.5、毎朝21°Cから開始します。平日には祝日を含みます。夜間・対象外の日と日別設定は計算に含みません。')
 const saved=baseline-sum
 $('year').innerHTML='<article id="seasons"><div class="yearHead"><h2>'+weatherTitle+'</h2><div class="tabs" id="schedule"></div></div>'+
 '<p class="hint">'+tr('Select a month and replay one day. The replay starts with default controls.','월별 막대를 고르고 하루를 3D로 재생하세요. 재생 시 운영 조건이 기본값으로 바뀝니다.','月を選び、1日を3Dで再生します。再生時に運用設定が初期値に戻ります。')+'</p><div class="yearSum"><div><small>'+tr('Simulated electricity','모의 소비 전력량','消費電力量の試算')+' · '+selected.length+tr(' days','일','日')+'</small><b>'+fmt(sum)+unit+'</b></div><div><small>'+tr('Booking hours','예약 시간 점등','予約時点灯')+'</small><b>'+fmt(baseline)+unit+'</b></div><div><small>'+tr('Estimated reduction','예상 절감량','削減試算')+'</small><b>'+fmt(saved)+unit+' · '+(100*saved/baseline).toFixed(1)+'%</b></div></div>'+
 '<div class="yearKey">'+chips+'<span>━ '+tr('Booking hours','예약 시간 점등','予約時点灯')+'</span></div><div id="months">'+bars+'</div><div id="monthInfo"></div>'+
 '<details><summary>'+tr('Weather source and assumptions','자료 출처와 계산 조건','気象データと試算条件')+'</summary><p>'+assumptions+'</p><a href="https://www.ilmateenistus.ee/kliima/ajaloolised-ilmaandmed/">Keskkonnaagentuur · Tallinn-Harku</a> · <a href="SOURCES.md">'+tr('Methods','계산 방법','計算方法')+'</a></details></article><article id="validation"></article>'
 tabs('schedule',[tr('Mon–Fri','월~금','月〜金'),tr('All days','매일','毎日')],i=>{weekdays=!i;showYear()})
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
   run=day(policy);mode(0);$('weatherBox').scrollIntoView({block:'start'})
   $('play').click()
  }
 }
 validateMeter()
}
function validateMeter(){
 const data=seasonData.meters[meterIndex]
 const n=data.length
 const error=k=>data.reduce((s,r)=>s+Math.abs(r[1]-r[k]),0)
 const mae=error(2)/n,base=error(3)/n
 const wape=error(2)/data.reduce((s,r)=>s+r[1],0)*100
 const worst=data.reduce((a,r,i)=>Math.abs(r[1]-r[2])>Math.abs(data[a][1]-data[a][2])?i:a,0)
 const top=Math.max(...data.map(r=>Math.max(r[1],r[2])))
 const lines=[1,2].map(k=>{
  const path=data.map((r,i)=>((i===0||Date.parse(r[0])-Date.parse(data[i-1][0])>86400000)?'M':'L')+(i*900/(n-1)).toFixed(2)+' '+(110-103*r[k]/top).toFixed(1)).join('')
  return '<path stroke="'+(k===1?'#09695f':'#b05a19')+'" stroke-width="1.8" d="'+path+'" fill="none"/>'
 }).join('')
 const status=tr('Mean absolute error','평균 절대 오차','平均絶対誤差')
 const description=tr('A separate daily energy forecast for two public TalTech meters. Neither meter has a verified link to the 24 rooms. Error here does not validate the 3D simulation.','탈린공대 공개 계량기 두 대의 하루 사용량 예측입니다. 24실과 계량기의 대응 관계가 확인되지 않아 이 오차로 3D 모델의 정확도를 판단할 수 없습니다.','TalTechの公開メーター2台の日別予測です。24室との対応が未確認のため、この誤差では3Dモデルの精度を評価できません。')
 const lower=mae<base
 const outcome=lower?tr('Lower error than last week','전주 대비 오차 감소','前週比で誤差減少'):tr('Higher error than last week','전주 대비 오차 증가','前週比で誤差増加')
 $('validation').innerHTML='<div class="yearHead"><h2>'+tr('Meter forecast check','실측 계량기 예측 검증','実測メーターでの予測検証')+'</h2><div class="tabs" id="meters"></div></div><p>'+description+'</p>'+
 '<div class="yearSum"><div><small>'+status+'</small><b>'+mae.toFixed(1)+' kWh</b></div><div><small>'+tr('Same day last week','전주 같은 요일 기준 오차','前週同曜日の誤差')+'</small><b>'+base.toFixed(1)+' kWh</b></div><div><small>WAPE · '+n+'/365 '+tr('days','일','日')+'</small><b>'+wape.toFixed(1)+'%</b></div></div>'+
 '<div class="yearHead"><strong class="'+(lower?'good':'caution')+'">'+outcome+' '+Math.abs(100*(mae/base-1)).toFixed(1)+'%</strong><button id="worst">'+tr('Largest error','최대 오차','最大誤差')+' →</button></div><div id="meterRead"></div>'+
 '<svg id="meterPlot" viewBox="0 0 900 112" aria-hidden="true" preserveAspectRatio="none">'+lines+'<path id="meterCursor" stroke="#17384d" stroke-width="2"/></svg><input id="meterSeek" type="range" min="0" max="'+(n-1)+'" aria-label="'+tr('Measured day','검증 날짜','検証日')+'"><div class="yearHead"><small>2024.07</small><small>2025.06</small></div><p>'+tr('Only dates with complete hourly checks and a baseline are scored. The slider skips missing days. Forecasts use seven similar earlier days and lagged weather.','시간별 검사를 통과하고 전주 기준값이 있는 날짜만 비교합니다. 슬라이더는 누락일을 건너뜁니다. 과거 유사일 7일과 이전 기상 기록으로 예측합니다.','全時間の検査と前週の比較値が揃った日のみ集計します。欠測日は飛ばします。過去の類似日7日と過去の気象記録から予測します。')+' <a href="SOURCES.md">SmartlivingEPC · CC BY 4.0</a></p>'
 const meaning=document.createElement('p')
 meaning.className='hint'
 meaning.textContent=tr('WAPE divides the sum of absolute errors by total measured energy. The baseline uses the same weekday one week earlier.','WAPE는 오차의 절댓값을 합산한 뒤 실측 사용량 합계로 나눈 비율입니다. 비교 기준은 일주일 전 같은 요일의 사용량입니다.','WAPEは絶対誤差の合計を実測使用量の合計で割った比率です。比較基準は前週同曜日の使用量です。')
 $('validation').append(meaning)
 tabs('meters',['A · 3328','B · 0659'],i=>{meterIndex=i;validateMeter()})
 active('meters',meterIndex)
 const read=i=>{
  const [date,v,p]=data[i]
  $('meterRead').innerHTML='<b>'+date+'</b><span class="good">'+tr('Observed','실측','実測')+' '+v.toFixed(1)+'</span><span class="caution">'+tr('Forecast','예측','予測')+' '+p.toFixed(1)+' kWh</span>'
  $('meterSeek').value=i;$('meterSeek').setAttribute('aria-valuetext',date)
  $('meterCursor').setAttribute('d','M'+i*900/(n-1)+' 0v112')
 }
 $('meterSeek').oninput=e=>read(+e.target.value)
 $('meterPlot').onclick=e=>read(Math.max(0,Math.min(n-1,Math.round((n-1)*e.offsetX/e.currentTarget.clientWidth))))
 $('worst').onclick=()=>read(worst)
 read(n-1)
}
