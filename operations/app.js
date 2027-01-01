'use strict'
const $=id=>document.getElementById(id)
const url=new URL(location.href)
let stored
try{stored=localStorage.getItem('labs-language')}catch{}
const lang=[url.searchParams.get('lang'),stored,...(navigator.languages||[]),navigator.language].map(v=>v?.split('-')[0]).find(v=>['en','ko','ja'].includes(v))||'en'
const tr=(en,ko,ja)=>({en,ko,ja})[lang]
document.documentElement.lang=lang
$('lang').value=lang
$('officeLink').href+='?lang='+lang
$('officeLink').textContent=tr('Aalborg · Switch signal and ceiling light in six offices →','올보르 사무실 6곳 · 점등 신호와 실제 밝기 비교 →','オールボーの6室 · 点灯信号と明るさを比較 →')
$("schoolLink").href+="?lang="+lang
$("schoolLink").textContent=tr("School · Compare three classrooms on one air handler →","학교 실측 · 공조기 한 대에 연결된 세 교실 비교 →","学校の実測値 · 同じ空調機につながる3教室を比較 →")
const openSourceName=tr('Aetherion Open Source','에테리온 오픈소스','エテリオンのオープンソース')
$('home').innerHTML='<i>← </i>'+tr('Aetherion Open Source','에테리온 오픈소스','エテリオンの<wbr>オープンソース')
$('home').href='https://labs.atrn.ai/'+(lang==='en'?'':lang+'/')+'?lang='+lang
const fmt=n=>Math.round(n).toLocaleString(lang)
const money=n=>(n<0?'−':'')+'₩'+fmt(Math.abs(n))
const ppm=x=>Math.round(x)+' ppm'
const time=$('time')
const captions=[tr('Occupancy','재실','在室'),tr('Lighting','조명','照明'),tr('Air · CO₂','공기질 · CO₂','空気質 · CO₂'),tr('Booking','회의실 예약','会議室予約'),tr('Room temperature','실내 온도','室温')]
const layerNames=[tr('People','재실','在室'),captions[1],'CO₂',tr('Booking','예약','予約'),tr('Temp.','온도','室温')]
const roles=[tr('Operations','운영실','運用'),tr('Savings','절감·투자','削減・費用'),tr('Year & accuracy','연간·정확도','年間・精度'),tr('Buildings','건물 비교','建物比較')]
let annual=false
const floors=['B1','1F','2F','3F',tr('All','전체','全階')]
const preset=[
 [90,0,tr('Meeting','회의 중','会議中')],
 [134,3,tr('No-show','미사용','未使用')],
 [328,1,tr('Daylight','자연광','自然光')],
 [369,0,tr('Outage','신호 끊김','通信断')],
 [616,1,tr('Closing','퇴근','退勤')]
]
const tags=[
 [tr('In use','재실','在室'),tr('Empty','비어 있음','無人'),tr('Unknown','미상','不明')],
 [tr('Bright','높은 출력','高出力'),tr('Dimmed','감광','減光'),tr('Off','꺼짐','消灯')],
 ['≥ 920 ppm','700–919','< 700'],
 [tr('Booked','예약 중','予約済'),tr('Released','자동 해제','自動解放'),tr('Free','예약 없음','空き')],['≥ 24 °C','20–24 °C','< 20 °C']
]
const palette=[['#138576','#a8dcd4','#f0a14b'],['#f19e34','#fcd983','#91a9bc'],['#ea8150','#eac554','#55bcb1'],['#427ca9','#60c7ae','#c4d6e1'],['#e98854','#83cbc0','#75a7db']]
const rules=[['conditioning',tr('Heating & cooling to\u00a022\u00a0°C','냉난방 목표\u00a022\u00a0°C','空調 目標22\u00a0°C')],['smart',tr('Occupancy & daylight dimming','재실·자연광에 따라 밝기 조절','在室・昼光による調光')],['release',tr('Release unused rooms after 10 min','10분 미사용 시 예약 해제','10分間未使用で予約を解除')],['vent',tr('Demand-controlled ventilation','인원·CO₂에 따라 환기 조절','人数・CO₂に応じた換気')],['cloud',tr('Overcast sky','흐린 날씨','曇り空')]]
// The rule each layer responds to, highlighted next to the drawing.
const layerRule=['smart','smart','vent','release','conditioning']
const fields=[
 ['cost',tr('Installation · ₩','초기 투자비 · 원','初期投資額 · ₩'),1500000,0,1e10],
 ['price',tr('Electricity · ₩/kWh','전력 단가 · 원/kWh','電力単価 · ₩/kWh'),160,0,10000],
 ['days',tr('Operating days / year','연간 운영일','年間稼働日数'),250,1,365],
 ['service',tr('Annual upkeep · ₩','연간 유지비 · 원','年間維持費 · ₩'),80000,0,1e9],
 ['heatingCOP',tr('Heating COP','난방 성능계수 (COP)','暖房COP'),3,1,8],
 ['coolingCOP',tr('Cooling COP','냉방 성능계수 (COP)','冷房COP'),3.5,1,8],
 ['rate',tr('Discount rate · %','할인율 · %','割引率 · %'),5,0,100]
]
let policy=defaults(),run=day(policy),t=90,layer=0,room=rooms.find(r=>r.id===52),stack=false,owner=false,handle,task=0
const map=floorMap($('map'),id=>choose(id))
function tabs(id,labels,fn){
 $(id).replaceChildren(...labels.map((label,i)=>{
  const b=document.createElement('button')
  b.innerHTML=label;b.onclick=()=>fn(i);return b
 }))
}
function active(id,i){[...$(id).children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i))}
function label(id,s){$(id).title=s;$(id).setAttribute('aria-label',s)}
function setText(id,s){if($(id).textContent!==s)$(id).textContent=s}
function stop(){
 clearInterval(handle);handle=null;playState();setText('play','▶');label('play',tr('Play day','하루 재생','1日を再生'))
}
function seek(n){stop();t=n;render()}
function choose(id){
 stop();room=rooms.find(r=>r.id===id);stack=false
 setText('zoom','＋');map.reset();render()
}
function recompute(){endTrial();run=day(policy);graph();render()}
let portfolio=false,deskGuide
function mode(i){
 portfolio=i===3
 $('sceneCredit').hidden=portfolio
 $('portfolio').hidden=!portfolio
 $('about').hidden=portfolio
 if(deskGuide===undefined)deskGuide=$('guide').innerHTML
 $('guide').innerHTML=portfolio?tr('Pick a building and select a date to see why it was flagged. Use Lighting faults to review a separate three-building simulation.','건물과 날짜를 골라 야간 전력량이 평소와 얼마나 달랐는지 확인하세요. 조명 장애를 누르면 별도 모의 단지에서 점검이 필요한 구역을 볼 수 있습니다.','建物と日付を選び、夜間使用量と基準の差を確認します。照明障害では別の3棟の模擬データを確認できます。'):deskGuide
 $('sim').hidden=portfolio
 if(i!==0){endTrial();$('roomReturn').hidden=true}
 stop();$('week').dispatchEvent(new Event('pauseArchive'));owner=i===1;annual=i===2;$('desk').hidden=i!==0;$('owner').hidden=!owner;$('year').hidden=!annual;active('role',i)
 document.querySelector('h1').textContent=portfolio?tr("Energy and fault review","건물별 에너지·장애 점검","建物別の電力・障害点検"):annual?tr('Power and model accuracy','연간 전력과 모델 정확도','年間電力と精度'):owner?tr('Savings and payback','절감량과 투자 회수','削減量と投資回収'):tr('Building operations in 3D','통합 3D 빌딩 운영실','3Dビル統合管理室')
 document.title=document.querySelector('h1').textContent+' · '+openSourceName
 if(portfolio)startReview();else if(annual)showYear();else if(owner)investment();else {
  for(const [id,,value] of fields)if((id==='heatingCOP'||id==='coolingCOP')&&!$(id).validity.valid)$(id).value=value
  graph();render()
 }
 if(location.protocol!=='file:'){
  if((i!==1&&['#idlePanel','#roomRank','#fieldStudy','#meteredStudy','#lightPolicy'].includes(url.hash))||(i!==2&&['#meterCheck','#validation','#external','#calendarReview'].includes(url.hash)))url.hash=''
  url.searchParams.set('role',portfolio?'portfolio':annual?'year':owner?'owner':'desk')
  history.replaceState(null,'',url)
 }
}
function render(){
 const s=run.history.get(room.id)[t],a=run.totals[t]
 const index=r=>[r.lost?2:r.people?0:1,r.output>60?0:r.output?1:2,r.co2>=920?0:r.co2>=700?1:2,r.reserved?0:r.returned?1:2,r.temperature>=24?0:r.temperature>=20?1:2][layer]
 const colors=r=>window.gridTone?.(r)||palette[layer][index(r)]
 const ppl=n=>n==null?tags[0][2]:tr(n+(n===1?' person':' people'),n+'명',n+'人')
 const booked=r=>tags[3][r.reserved?0:r.returned?1:2]
 const values=r=>[ppl(r.people),r.output+'%',ppm(r.co2),booked(r),r.temperature.toFixed(1)+' °C']
 $('room').value=room.id
 if(!$('roomReturn').hidden)updateRoomMoment()
 active('floors',stack?4:room.f);active('metrics',layer)
 active('tour',room.id===52?preset.findIndex(p=>p[0]===t):-1)
 time.value=t;time.setAttribute('aria-valuetext',clock(t))
 updateMonitor(a);displayTrial()

 setText('roomNow',tr('Selected room','선택한 방','選択中の部屋')+' R'+room.id+' · '+floors[room.f]+' · '+Math.round(room.area)+' m² · '+tr(room.fixtures+(room.fixtures===1?' light':' lights'),'조명 '+room.fixtures+'개','照明'+room.fixtures+'灯'))
 values(s).forEach((v,i)=>setText('m'+i,v))
 setText('watt',Math.round(s.watts)+' W');setText('ach',tr('Air ×'+s.ach+'/h','환기 '+s.ach+'회/시','換気 '+s.ach+'回/時'))
 const daylight=Math.round(s.daylight*100)+'%'
 const msg=[
 s.lost?tr('Both counters are offline, so vacancy is unconfirmed.','두 인원 센서의 신호가 끊겨 빈방인지 알 수 없습니다.','両カウンターが停止し、無人とは判断できません。'):s.people?tr('Two simulated counters agree. Lights and ventilation follow this count.','두 가상 센서가 같은 인원을 감지했습니다. 이 인원에 맞춰 조명과 환기를 조절합니다.','模擬カウンター2台の人数が一致。照明と換気はこの人数に従います。'):tr('Both counters read zero. A booking still holds the lights at 30%.','두 센서 모두 사람이 없다고 감지했습니다. 예약이 남아 있으면 조명을 30%로 유지합니다.','両方とも0人です。予約中は照明を30%に保ちます。'),
 tr('Daylight share '+daylight+'. ','자연광 보정값 '+daylight+'. ','昼光補正値 '+daylight+'。')+(!policy.smart?tr('Lights stay at full output.','전등을 모두 최대 출력으로 유지합니다.','全灯を最大出力で維持します。'):s.lost?tr('Dimming is suspended.','감광을 보류합니다.','調光を保留します。'):s.people?tr('More daylight lowers the output.','자연광이 강할수록 출력을 줄입니다.','昼光が強いほど出力を抑えます。'):s.reserved?tr('Dimmed while waiting.','입실을 기다리는 동안 밝기를 낮춥니다.','予約待機中は減光します。'):tr('Empty and unbooked, so lights are off.','사람도 예약도 없어 조명을 끕니다.','無人で予約もないため消灯します。')),
 tr('Air is replaced '+s.ach+' times an hour. ','지금은 한 시간에 '+s.ach+'번 환기합니다. ','現在の換気は毎時'+s.ach+'回です。')+tr('A fixed 0.5 would reach ','0.5번으로 고정하면 ','毎時0.5回に固定すると')+ppm(s.baseCO2)+tr('.','입니다.','になります。'),
 s.returned?tr('No one arrived for 10 minutes, so the room was released.','10분간 입실이 없어 예약을 해제했습니다. 다른 팀이 쓸 수 있습니다.','10分間入室がなかったため、予約を解除しました。'):s.lost?tr('The count is unreliable, so the booking is kept.','인원이 불확실해 예약을 유지합니다.','人数が不明なため予約を維持します。'):s.reserved?tr('Reserved until ','예약 종료 시각 ','予約終了 ')+clock(t-t%60+60)+'.':tr('No booking right now.','현재 예약이 없습니다.','現在予約はありません。')
 ]
 const tip=s.lost?tr('R52 · Signal lost','R52 · 신호 끊김','R52 · 通信断'):'R'+room.id+' · '+captions[layer]
 setText('thermal',!policy.conditioning?tr('HVAC off','냉난방 끔','空調なし'):Math.abs(s.hvac)<.5?tr('Idle','대기','待機'):(s.hvac>0?tr('Heating','난방','暖房'):tr('Cooling','냉방','冷房'))+' '+(Math.abs(s.hvac)/1000).toFixed(2)+' kW')
 msg[4]=tr('Heat from people, lights and sun: ','사람·조명·햇빛에서 들어오는 열 ','人・照明・日射による熱 ')+Math.round(s.gains)+' W. '+tr('With heating and cooling off: ','냉난방을 끄면 ','空調を切ると ')+s.freeTemp.toFixed(1)+' °C'+tr('.','입니다.','です。')
 const detail='<b>'+tip+'</b>'+msg[layer]
 if($('explain').innerHTML!==detail)$('explain').innerHTML=detail
 const prompt=s.lost?tr('Assign a field check, then simulate repair.','점검을 배정하고 복구를 실행해 보세요.','点検を依頼し、復旧を試してください。'):
 layer===4?tr('Compare the solid temperature trace with the dashed unconditioned room.','실내 온도 실선과 냉난방을 끈 경우의 점선을 비교하세요.','室温の実線と空調なしの破線を比較してください。'):
 layer===3?tr('Toggle automatic release to compare a booked room with an unused one.','예약 자동 해제를 껐다 켜고, 예약 상태와 조명 출력을 비교하세요.','自動解除を切り替えて予約状態と照明出力を比較します。'):
 layer===1?tr('Compare light output with dimming on and off.','자동 밝기 조절을 껐다 켜며 이 방의 조명 전력과 하루 사용량을 비교하세요.','調光を切り替え、部屋の電力と1日の使用量を比較します。'):
 layer===2?tr('Toggle ventilation and compare CO₂ in the same room.','환기 조절을 껐다 켜고 같은 방의 CO₂를 비교하세요.','換気制御を切り替えて同じ部屋のCO₂を比較します。'):
 tr('Press play or pick a time. Then select a colored room or a value under the drawing.','재생하거나 시각을 고른 뒤, 색이 있는 방이나 도면 아래 값을 눌러 보세요.','再生するか時刻を選び、色の付いた部屋や図面の下の値を押してください。')
 setText('prompt',prompt)
 energyDesk(s)
 if(task&&t<task)task=0
 const fault=run.history.get(52)[t].lost
 const repaired=policy.repair!==null&&t>=policy.repair
 $('incident').hidden=!fault&&!repaired
 $('incident').classList.toggle('done',repaired)
 $('fix').hidden=repaired
 $('incident').querySelector('span').textContent=repaired?tr('R52 · Signal restored ','R52 · 신호 복구 완료 ','R52 · 復旧済み ')+clock(policy.repair):task?tr('R52 · Check assigned ','R52 · 점검 배정 ','R52 · 点検依頼 ')+clock(task):tr('R52 · Sensor outage','R52 · 센서 이상','R52 · センサー異常')
 setText('fix',task?tr('Simulate repair','복구해 보기','復旧を試す'):tr('Assign check','점검 배정','点検を依頼'))
 $('legend').innerHTML=tags[layer].map((v,i)=>'<span><i style="background:'+palette[layer][i]+'"></i>'+v+'</span>').join('')+'<span><i class="hatch"></i>'+tr('Not modeled','계산 제외','計算対象外')+'</span>'
 const inside=$('zoom').textContent==='−'
 $('zoom').setAttribute('aria-pressed',inside)
 $('zoom').dataset.view=inside?tr('Floor','층 보기','フロア'):tr('Room','실내','室内')
 for(const [key] of rules)$(key).closest('label').classList.toggle('related',key===layerRule[layer])
 showSky();roomTrace();window.showRoomPower?.(s);window.showRoomGrid?.()
 map.draw({room,stack,run,t,layer,colors,unit:r=>(layer===1&&window.gridBadge?.(r))||values(r)[layer]})
}
let yearBasis=true
function investment(){
 const invalid=fields.some(([id])=>!$(id).validity.valid)
 $('idlePanel').hidden=invalid
 $('toRooms').disabled=invalid
 active('basis',yearBasis?0:1)
 if(invalid){$('balance').replaceChildren();$('profit').textContent=tr('Enter a valid value in each field.','입력 범위를 확인하세요.','入力範囲を確認してください。');$('compare').replaceChildren();return}
 showEnergy();showReview()
 $('days').hidden=yearBasis;$('recordedDays').hidden=!yearBasis
 const ref=$('baseType').selectedOptions[0].textContent
 const {daily,heating,cooling}=consumption()
 if(!yearBasis){
  yearJob++
  const days=+$('days').value,saved=daily.reference.total-daily.active.total
  $('compare').classList.remove('busy')
  $('costSky').textContent=policyWeather()+' · '+tr('one day saves '+saved.toFixed(1)+' kWh, multiplied by '+days+' days. Winter and summer are not part of this figure.','하루 절감량 '+saved.toFixed(1)+' kWh에 '+days+'일을 곱했습니다. 겨울과 여름의 차이는 들어 있지 않습니다.','1日の削減量'+saved.toFixed(1)+' kWhに'+days+'日を掛けた値です。冬と夏の差は含みません。')
  return payback(saved,days,saved/daily.reference.total)
 }
 yearFor(policy,$('baseType').value,sum=>{
  const {days,used,reference,saved}=yearElectricity(sum,heating,cooling)
  $('compare').classList.remove('busy')
  $('recordedDays').textContent=days
  $('costSky').textContent=tr('“'+ref+'” '+fmt(reference)+' kWh → these rules '+fmt(used)+' kWh. '+days+' weekdays with the 2025 weather recorded in Tallinn.',ref+' '+fmt(reference)+' kWh → 지금 제어 규칙 '+fmt(used)+' kWh. 2025년 탈린 기상 관측으로 평일 '+days+'일을 계산했습니다.',ref+' '+fmt(reference)+' kWh → 現在の制御 '+fmt(used)+' kWh。2025年タリンの気象観測で平日'+days+'日を計算しました。')
  payback(saved/days,days,saved/reference)
 },part=>{
  $('compare').classList.add('busy')
  $('costSky').textContent=tr('Recalculating the year for these rules','바뀐 규칙으로 1년을 다시 계산하는 중','変更した制御で1年を再計算中')+' · '+Math.round(part*100)+'%'
 })
}
// Money for one average day repeated over the operating days.
function payback(saved,days,share){
 const value=id=>+$(id).value
 const {gross,net,cash,npv,payback}=economics(saved,value('cost'),value('price'),days,value('service'),value('rate'))
 const percent=n=>(n<0?'−':'')+Math.abs(100*n).toFixed(1)+'%'
 const cards=[
 [tr('Electricity saved a year','연간 전력 절감량','年間の電力削減量')+' · '+percent(share),fmt(saved*days)+' kWh'],
 [tr('Lower bill a year','연간 전기료 절감','年間の電気料金削減額'),money(gross)],
 [tr('After upkeep','유지비를 뺀 연 절감액','維持費を引いた年間削減額'),money(net)],
 [tr('Simple payback','단순 회수 기간','単純回収期間'),payback===null?tr('No payback','회수 불가','回収不可'):payback.toFixed(1)+tr(' yr','년','年')]
 ]
 const {typical:[low4,high4],worst}=fourWeekError
 $('modelError').textContent=tr('Against two real meters, four-week totals from this model were usually '+low4+'–'+high4+'% off and up to '+worst+'%. '+(Math.abs(100*share)<worst?'That is more than the saving above, so treat it as an estimate to check on site.':''),'같은 계산식을 실제 계량기 두 곳과 비교하면 4주 합계가 보통 '+low4+'~'+high4+'%, 최대 '+worst+'% 어긋났습니다.'+(Math.abs(100*share)<worst?' 위 절감률보다 큰 오차이므로 현장에서 확인할 추정치로 보세요.':''),'同じ計算式を実際のメーター2台と比べると、4週間の合計は通常'+low4+'〜'+high4+'%、最大'+worst+'%ずれました。'+(Math.abs(100*share)<worst?'上の削減率より大きい誤差なので、現地で確かめるべき推定値と考えてください。':''))
 $('compare').innerHTML=cards.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
 const low=Math.min(...cash,0),high=Math.max(...cash,0),y=v=>12+76*(high-v)/(high-low||1)
 const color=npv<0?'var(--warm)':'var(--brand)'
 const divisor=Math.max(Math.abs(low),Math.abs(high))>=1e8?1e6:1000
 const plot='<div class="cash" role="img" aria-label="'+tr('Cumulative discounted cash flow','누적 할인 현금흐름','累積割引キャッシュフロー')+': '+cash.map((v,i)=>i+' '+money(v)).join(', ')+'"><hr style="top:'+y(0)+'%">'+cash.map((v,i)=>'<div'+(v<0?' class="due"':'')+'><i style="top:'+Math.min(y(v),y(0))+'%;height:'+Math.abs(y(v)-y(0))+'%"></i><b style="top:calc('+y(v)+'% '+(v<0?'+ 1px':'- 21px')+')">'+(v<0?'−':'')+fmt(Math.abs(v)/divisor)+'</b><small>'+i+tr(' yr','년','年')+'</small></div>').join('')+'</div>'
 const need=breakEven(value('cost'),value('price'),value('service'),value('rate'))
 const goal=Number.isFinite(need)?tr('Breaking even within five years takes '+fmt(need)+' kWh a year. The model gives '+fmt(saved*days)+'.','5년 안에 본전이 되려면 1년에 '+fmt(need)+' kWh를 줄여야 합니다. 모델이 계산한 값은 '+fmt(saved*days)+' kWh입니다.','5年で元を取るには年'+fmt(need)+' kWhの削減が必要です。モデルの計算値は'+fmt(saved*days)+' kWhです。'):''
 $('profit').innerHTML='<h2>'+tr('Value after five years','5년 뒤 순현재가치','5年後の正味現在価値')+'</h2><strong style="color:'+color+'">'+money(npv)+'</strong><p>'+goal+'</p>'+plot+'<p>'+(divisor===1000?tr('Cumulative discounted cash flow · ₩ thousands','누적 할인 현금흐름 · 천 원','累積割引キャッシュフロー · 千ウォン'):tr('Cumulative discounted cash flow · ₩ millions','누적 할인 현금흐름 · 백만 원','累積割引キャッシュフロー · 百万ウォン'))+'</p><button id="compareMode">'+(policy.smart?tr('Compare without dimming','감광을 끄고 비교','調光なしで比較'):tr('Turn dimming back on','감광 다시 켜기','調光を戻す'))+'</button>'
 $('inputResult').innerHTML=cards[3][0]+' <b>'+cards[3][1]+'</b> · '+tr('after five years','5년 뒤','5年後')+' <b>'+money(npv)+'</b>'
 $('compareMode').onclick=()=>{policy.smart=!policy.smart;$('smart').checked=policy.smart;recompute();investment();$('compareMode')?.focus({preventScroll:true})}
}
function init(){
 setText('help',tr('Guide','체험 가이드','ガイド'))
 setText('sim',tr('Simulation','모의 운영','シミュレーション'))
 $('guide').innerHTML='<b>'+tr('Three steps','세 단계로 둘러보기','3つの手順')+'</b><ol><li>'+[
  tr('Press play, or pick a time above the drawing.','▶를 눌러 하루를 재생하거나 도면 위의 시각을 고릅니다.','▶で1日を再生するか、図面の上の時刻を選びます。'),
  tr('Select a colored room, or a value under the drawing to recolor it.','색이 있는 방을 고릅니다. 도면 아래 값을 누르면 그 값에 따라 색이 바뀝니다.','色の付いた部屋を選びます。図面の下の値を押すと、その値で色分けされます。'),
  tr('Switch a rule off and on. The daily electricity and the room chart change at once.','제어 규칙을 껐다 켭니다. 하루 전력량과 방의 그래프가 바로 달라집니다.','制御をオン・オフします。1日の電力量と部屋のグラフがすぐ変わります。')
 ].join('</li><li>')+'</li></ol><p>'+tr('The room button lifts the walls. Dashed strokes there mark modeled heating, cooling or ventilation. They are not an air-flow simulation.','실내 버튼을 누르면 벽을 걷어낸 입체도가 열립니다. 점선은 냉난방이나 환기가 작동한다는 표시이며 실제 기류 해석은 아닙니다.','室内ボタンで壁を外した立体図を開きます。破線は空調や換気の作動を示す模式表示で、気流解析ではありません。')+'</p><button id="toControls">'+tr('Show controls ↓','첫 조작 위치 보기 ↓','操作箇所を表示 ↓')+'</button>'
 $('help').setAttribute('aria-controls','guide')
 $('help').setAttribute('aria-expanded','false')
 $('help').onclick=()=>{$('guide').hidden=!$('guide').hidden;$('help').setAttribute('aria-expanded',String(!$('guide').hidden))}
 $('guide').onclick=e=>{
  if(e.target.id!=='toControls')return
  if($('desk').hidden)mode(0)
  $('help').click()
  $('play').scrollIntoView({block:'center'})
  $('play').focus({preventScroll:true})
 }
 $('lang').onchange=()=>{
  const l=$('lang').value
  try{
   localStorage.setItem('labs-language',l)
   const values=fields.map(([id])=>$(id).value)
   sessionStorage.setItem('operations-view',JSON.stringify({t,layer,id:room.id,stack,base:$('baseType').value,values,policy,task,yearBasis}))
  }catch{}
  url.searchParams.set('lang',l);url.searchParams.set('role',portfolio?'portfolio':annual?'year':owner?'owner':'desk');location.assign(url.href)
 }
 tabs('role',roles,mode)
 tabs('tour',preset.map(([n,,s])=>'<span>'+clock(n)+'</span>'+s),i=>{
  endTrial();const [n,j]=preset[i]
  layer=j;t=n
  if(i===3&&policy.repair!=null){task=0;policy.repair=null;run=day(policy);graph()}
  choose(52)
 })
 tabs('floors',floors,i=>{
  if(i===4){stack=true;map.reset();setText('zoom','＋');render()}
  else choose(room.f===i?room.id:rooms.find(r=>r.f===i).id)
 })
 tabs('metrics',layerNames.map((v,i)=>'<small>'+v+'</small><em'+(['',' id="watt"',' id="ach"','',' id="thermal"'][i])+'></em><b id="m'+i+'"></b>'),i=>{layer=i;render()})
 Array.from($('metrics').children).forEach((b,i)=>{b.title=tr('Color the drawing by ','도면 색상 기준: ','図面の色分け: ')+captions[i]})
 for(const r of rooms)$('room').add(new Option(floors[r.f]+'  /  R'+r.id,r.id))
 $('room').onchange=()=>choose(+$('room').value)
 label('room',tr('Select room','공간 선택','部屋を選択'))
 label('map',tr('TalTech floor plan. Drag to rotate or select a room.','탈린공대 도면. 드래그로 회전, 오른쪽 드래그로 이동, 휠로 확대하거나 방을 선택하세요.','TalTechの図面。ドラッグで回転、部屋を選択。'))
 label('rotate',tr('Rotate','회전','回転'));label('zoom',tr('Room cutaway','실내 입체도','室内の立体図'));label('reset',tr('Reset view','시점 복원','視点を戻す'))
 label('nearer',tr('Zoom in','확대','拡大'))
 label('farther',tr('Zoom out','축소','縮小'))
 $('nearer').onclick=()=>map.zoom(.83)
 $('farther').onclick=()=>map.zoom(1/.83)
 $('rotate').onclick=map.rotate
 $('zoom').onclick=()=>{stack=false;setText('zoom',map.focus()?'−':'＋');render()}
 $('reset').onclick=()=>{stack=false;map.reset();setText('zoom','＋');render()}
 const toggle=([key,name])=>'<label><span>'+name+'</span><input type="checkbox" id="'+key+'" role="switch"></label>'
 $('rules').innerHTML=rules.slice(0,4).map(toggle).join('')
 $('met').insertAdjacentHTML('beforebegin',toggle(rules[4]))
 for(const [key] of rules){
  const n=$(key);n.checked=policy[key]
  n.onchange=()=>{stop();policy[key]=n.checked;recompute()}
 }
 $('fix').onclick=()=>{
  stop()
  if(task){choose(52);policy.repair=t;task=0;recompute()}else{task=t;choose(52)}
 }
 label('time',tr('Time of day','운영 시각','時刻'))
 setupMonitor();setupReview()
 setText('dayLabel',tr('Electricity for the day · 24 rooms','하루 전력량 · 24개 방','1日の電力量 · 24室'))
 setText('delta',tr('Hour by hour →','시간별로 보기 →','時間帯別に見る →'))
 setText('toRooms',tr('Compare rooms for one day →','하루 절감량을 방별로 비교 →','1日の削減量を部屋別に比較 →'))
 $('toRooms').onclick=()=>goToRooms()
 setText('toYear',tr('See it month by month →','월별로 보기 →','月別に見る →'))
 setText('savingsTitle',tr('What do these rules save in a year?','이 제어로 1년에 얼마나 줄어드나요?','この制御で1年にどれだけ減る？'))
 tabs('basis',[tr('2025 weather record','2025년 기상 기록','2025年の気象記録'),tr('One day × days','하루 × 운영일','1日 × 稼働日数')],i=>{yearBasis=!i;investment()})
 $('toYear').onclick=()=>{mode(2);window.scrollTo(0,0)}
 setText('toCheck',tr('Compare the model with real meters →','모델과 실제 계량기 비교 →','モデルと実際のメーターを比較 →'))
 $('toCheck').onclick=()=>{mode(2);showCheck('meterCheck');$('meterCheck').scrollIntoView({block:'start'})}
 time.oninput=()=>seek(+time.value)
 ;[0,180,360,540,660].forEach(n=>{
  const b=document.createElement('button');b.textContent=clock(n);b.onclick=()=>seek(n);document.querySelector('.ticks').append(b)
 })
 $('play').onclick=()=>{
  if(handle)return stop()
  if(t===660)t=0
  setText('play','Ⅱ');label('play',tr('Pause','일시 정지','一時停止'))
  handle=setInterval(()=>{t=Math.min(660,t+Number($('speed').value));render();if(t===660)stop()},170);playState()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 $('inputs').innerHTML='<h2>'+tr('Cost and efficiency','비용·효율 가정','費用と効率の前提')+'</h2>'+'<label>'+tr('Baseline','비교 기준','比較基準')+'<select id="baseType"><option value="schedule">'+tr('Booking hours','예약 시간 점등','予約時点灯')+'</option><option value="full">'+tr('All day','종일 점등','終日点灯')+'</option></select></label>'+fields.map(([id,k,v,min,max])=>'<label><span>'+k+'</span><input required type="number" inputmode="decimal" min="'+min+'" max="'+max+'" step="'+(id==='days'?1:'any')+'" value="'+v+'" id="'+id+'">'+(id==='days'?'<output id="recordedDays" hidden></output>':'')+'</label>').join('')+'<button id="default">'+tr('Reset assumptions','기본값 복원','初期値に戻す')+'</button>'+'<p id="inputResult"></p>'
 $('delta').onclick=()=>{inspectHour=Math.min(10,Math.floor(t/60));mode(1);window.scrollTo(0,0)}
 $('inputs').oninput=investment
 $('baseType').onchange=investment
 $('default').onclick=()=>{$('baseType').value='schedule';for(const [id,,v] of fields)$(id).value=v;investment()}
 $('limits').querySelector('summary').textContent=tr('How the electricity and money are calculated','전력과 비용 계산 조건','電力と費用の計算条件')
 $('limits').querySelector('p').textContent=tr('Booking hours uses full lighting throughout original bookings. All day keeps every fixture on from 08:00 to 19:00. Each baseline replays the effect of lamp heat on heating and cooling with the same occupancy, weather and ventilation. Electrical input equals delivered heat or cooling divided by the respective COP. The peak is the highest one-minute average. The yearly figure runs every recorded weekday of 2025 through the same workday, holidays included. A flat example price is used. Fan and pump power, demand charges and tax are excluded.','예약 시간 점등은 원래 예약된 시간에, 종일 점등은 08~19시에 조명을 최대로 켭니다. 각 기준에서 조명 발열에 따른 냉난방 변화를 다시 계산합니다. 재실·날씨·환기 조건은 같습니다. 냉난방 열출력을 각각의 성능계수(COP)로 나눠 소비전력으로 환산합니다. 최대 전력은 1분 평균의 최댓값입니다. 연간 값은 2025년 평일마다 같은 일정을 그날의 기상 기록으로 계산해 더한 것이며 공휴일도 포함합니다. 단가는 예시이고 팬·펌프 전력, 기본요금, 세금은 제외합니다.','予約時点灯は元の予約中、終日点灯は8〜19時に全灯を最大出力にします。在室・天気・換気を揃え、照明の発熱による冷暖房負荷の変化を基準ごとに再計算します。冷暖房の熱出力を各成績係数（COP）で割って消費電力に換算します。最大電力は1分平均の最大値です。年間値は2025年の平日ごとに同じ予定をその日の気象記録で計算した合計で、祝日も含みます。単価は例で、送風機・ポンプの電力、基本料金と税は含みません。')
 $('about').querySelector('summary').textContent=tr('What is real and how are results calculated?','실제 데이터와 모의 운영의 차이 · 계산 방법','実データとシミュレーションの違い・計算方法')
 setText('methods',tr('TalTech IFC outlines, walls and openings cover 115 spaces. Only the 24 colored rooms are modeled. People, fixtures, height, default weather, reservations and faults are synthetic. Two simulated counters must agree. Unknown occupancy holds lights at full output and prevents release. A 30 W light scales linearly with output. A single well-mixed volume per room uses 420 ppm outdoors, 3 m height, 0.005 L/s of CO₂ per occupant and 0.5, 3 or 6 air changes per hour. The 920 ppm control trigger is an example. No live devices. Repair and task actions last only in this tab until reload.','탈린공대 IFC에서 115개 공간의 윤곽·벽·개구부를 가져왔습니다. 색을 입힌 24개 공간만 계산합니다. 인원·조명 배치·높이·기본 날씨·예약·장애는 모의 조건입니다. 두 계수기가 일치해야 인원을 확정하며 신호 미상 시 자동 소등과 예약 해제를 보류합니다. 조명 한 개의 최대 전력은 30 W이며 출력에 비례합니다. 방마다 공기가 고르게 섞인다고 가정하고 외기 420 ppm, 높이 3 m, 1인당 CO₂ 발생량 0.005 L/s, 시간당 환기 0.5·3·6회를 적용합니다. 920 ppm은 모의 제어 기준입니다. 실제 설비와 연결되지 않으며 점검과 복구는 새로고침 시 초기화됩니다.','TalTechのIFCに基づく115区画のうち、色付きの24室のみを計算。人数、照明配置、高さ、初期の天候、予約、障害は模擬条件です。カウンター2台が一致しない場合は消灯と予約解除を保留。1灯30 Wで出力に比例すると仮定します。各室は完全混合、外気420 ppm、高さ3 m、1人あたりCO₂発生量0.005 L/s、毎時換気回数0.5・3・6回。920 ppmは制御例です。実機接続はなく、再読み込みで作業と復旧はリセットされます。'))
 const links=['occupancy-engine/','building-gym/lighting/studio.html','building-failure-lab/air-replay/','room-intelligence/campus/twin/']
 $('related').innerHTML='<a class="up" href="https://labs.atrn.ai/demo/building-gym/?lang='+lang+'">← Building Gym</a>'+links.map((path,i)=>'<a href="https://labs.atrn.ai/demo/'+path+'?lang='+lang+'">'+[captions[0],captions[1],tr('Air quality · PM₂.₅','공기질 · PM₂.₅','空気質 · PM₂.₅'),captions[3]][i]+' →</a>').join('')
 keepView([...fields.map(([id])=>id),'baseType',...rules.map(([id])=>id),['basis',()=>yearBasis?'year':'day',v=>{yearBasis=v!=='day'}]],url)
 for(const [id] of rules)policy[id]=$(id).checked
 run=day(policy)
 try{
  const raw=sessionStorage.getItem('operations-view')
  sessionStorage.removeItem('operations-view')
  const prev=raw&&JSON.parse(raw)
  if(prev&&Number.isInteger(prev.t)&&prev.t>=0&&prev.t<=660){
   t=prev.t
   room=rooms.find(r=>r.id===prev.id)||room
   layer=[0,1,2,3,4].includes(prev.layer)?prev.layer:0
   stack=prev.stack===true
   for(const [id] of rules)if(typeof prev.policy?.[id]==='boolean')$(id).checked=policy[id]=prev.policy[id]
   if(Number.isInteger(prev.policy?.repair)&&prev.policy.repair>=362&&prev.policy.repair<400)policy.repair=prev.policy.repair
   if(Number.isInteger(prev.task)&&prev.task>=362&&prev.task<400)task=prev.task
   policy.seed=archiveSeed(prev.policy?.seed)
   if(prev.policy?.forecast){
    const record=seasonData.records.find(row=>observedDay(row).day===prev.policy.forecast.day)
    policy.forecast=prev.policy.forecast.observed&&record?observedDay(record):storedForecast()
   }
   run=day(policy)
   if(prev.base==='full')$('baseType').value='full'
   yearBasis=prev.yearBasis!==false
   fields.forEach(([id],i)=>{if(typeof prev.values?.[i]==='string')$(id).value=prev.values[i]})
  }
 }catch{}
 setupEnvironment();showSky();graph();mode(url.searchParams.get('role')==='portfolio'?3:url.searchParams.get('role')==='year'?2:(url.searchParams.get('role')==='owner'||(location.hash==='#meteredStudy'&&!url.searchParams.has('role')))?1:0)
}
// The saved choice, or the system setting until there is one.
const systemDark=matchMedia('(prefers-color-scheme: dark)')
function readTheme(){
 let saved
 try{saved=localStorage.getItem('labs-theme')}catch{}
 setOpsTheme(saved==='dark'||saved!=='light'&&systemDark.matches)
}
readTheme()
systemDark.addEventListener('change',readTheme)
window.addEventListener('storage',e=>{if(e.key===null||e.key==='labs-theme')readTheme()})
init()
function followRoomRank(){
 if(owner&&['#fieldStudy','#meteredStudy','#lightPolicy'].includes(location.hash))requestAnimationFrame(()=>$(location.hash.slice(1))?.scrollIntoView({block:'start'}))
 if(owner&&location.hash==='#roomRank')requestAnimationFrame(()=>goToRooms())
}
addEventListener('hashchange',followRoomRank)
addEventListener('load',followRoomRank)
