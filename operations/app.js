'use strict'
const $=id=>document.getElementById(id)
const url=new URL(location.href)
let stored
try{stored=localStorage.getItem('labs-language')}catch{}
const lang=[url.searchParams.get('lang'),stored,...(navigator.languages||[]),navigator.language].map(v=>v?.split('-')[0]).find(v=>['en','ko','ja'].includes(v))||'en'
const tr=(en,ko,ja)=>({en,ko,ja})[lang]
document.documentElement.lang=lang
$('lang').value=lang
const openSourceName=tr('Aetherion Open Source','에테리온 오픈소스','エテリオンのオープンソース')
$('home').textContent='← '+openSourceName
$('home').href='https://labs.atrn.ai/'+(lang==='en'?'':lang+'/')
const fmt=n=>Math.round(n).toLocaleString(lang)
const money=n=>(n<0?'−':'')+'₩'+fmt(Math.abs(n))
const ppm=x=>Math.round(x)+' ppm'
const time=$('time')
const captions=[tr('Occupancy','재실','在室'),tr('Lighting','조명','照明'),tr('Air · CO₂','공기질 · CO₂','空気質 · CO₂'),tr('Booking','회의실 예약','会議室予約'),tr('Room temperature','실내 온도','室温')]
const roles=[tr('Operations','운영실','運用'),tr('Day & costs','하루·투자','日別・費用'),tr('Year & accuracy','연간·예측','年間・予測'),tr('Buildings','건물 비교','建物比較')]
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
 ['≥ 920 ppm','700–919 ppm','< 700 ppm'],
 [tr('Booked','예약 중','予約済'),tr('Released','자동 해제','自動解放'),tr('Free','예약 없음','空き')],['≥ 24 °C','20 – 24 °C','< 20 °C']
]
const palette=[['#138576','#a8dcd4','#f0a14b'],['#f19e34','#fcd983','#91a9bc'],['#ea8150','#eac554','#55bcb1'],['#427ca9','#60c7ae','#c4d6e1'],['#e98854','#83cbc0','#75a7db']]
const rules=[['conditioning',tr('Heating & cooling · 22 °C','냉난방 · 목표 22 °C','空調 · 目標22 °C')],['smart',tr('Occupancy & daylight dimming','재실·자연광 감광','在室・昼光による調光')],['release',tr('Release unused rooms after 10 min','10분 미사용 시 예약 해제','10分間未使用で予約を解除')],['vent',tr('Demand-controlled ventilation','인원·CO₂에 따라 환기 조절','人数・CO₂に応じた換気')],['cloud',tr('Overcast sky','흐린 날씨','曇り空')]]
const fields=[
 ['cost',tr('Installation · ₩','초기 투자비 · 원','初期投資額 · ₩'),1500000,0,1e10],
 ['price',tr('Electricity · ₩/kWh','전력 단가 · 원/kWh','電力単価 · ₩/kWh'),160,0,10000],
 ['days',tr('Operating days / year','연간 운영일','年間稼働日数'),250,1,365],
 ['service',tr('Annual upkeep · ₩','연 유지비 · 원','年間維持費 · ₩'),80000,0,1e9],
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
 document.querySelector('.heading small').hidden=portfolio
 if(i!==0)endTrial()
 stop();$('week').dispatchEvent(new Event('pauseArchive'));owner=i===1;annual=i===2;$('desk').hidden=i!==0;$('owner').hidden=!owner;$('year').hidden=!annual;active('role',i)
 document.querySelector('h1').textContent=portfolio?tr("Energy and fault review","건물별 에너지·장애 점검","建物別の電力・障害点検"):annual?tr('Seasonal energy and forecast accuracy','계절별 전력과 예측 오차','季節別の電力と予測誤差'):owner?tr('Energy and investment','에너지와 투자 분석','エネルギーと投資分析'):tr('Building operations in 3D','통합 3D 빌딩 운영실','3Dビル統合管理室')
 document.title=document.querySelector('h1').textContent+' · '+openSourceName
 if(portfolio)startReview();else if(annual)showYear();else if(owner)investment();else {
  for(const [id,,value] of fields)if((id==='heatingCOP'||id==='coolingCOP')&&!$(id).validity.valid)$(id).value=value
  graph();render()
 }
 if(location.protocol!=='file:'){
  if((i!==1&&url.hash==='#idlePanel')||(i!==2&&['#validation','#external','#calendarReview'].includes(url.hash)))url.hash=''
  url.searchParams.set('role',portfolio?'portfolio':annual?'year':owner?'owner':'desk')
  history.replaceState(null,'',url)
 }
}
function render(){
 const s=run.history.get(room.id)[t],a=run.totals[t]
 const index=r=>[r.lost?2:r.people?0:1,r.output>60?0:r.output?1:2,r.co2>=920?0:r.co2>=700?1:2,r.reserved?0:r.returned?1:2,r.temperature>=24?0:r.temperature>=20?1:2][layer]
 const colors=r=>palette[layer][index(r)]
 const ppl=n=>n==null?tags[0][2]:tr(n+(n===1?' person':' people'),n+'명',n+'人')
 const booked=r=>tags[3][r.reserved?0:r.returned?1:2]
 const values=r=>[ppl(r.people),r.output+'%',ppm(r.co2),booked(r),r.temperature.toFixed(1)+' °C']
 $('room').value=room.id
 active('floors',stack?4:room.f);active('metrics',layer)
 active('tour',room.id===52?preset.findIndex(p=>p[0]===t):-1)
 time.value=t;time.setAttribute('aria-valuetext',clock(t))
 updateMonitor(a);displayTrial()

 setText('area',room.area.toFixed(1)+' m² · '+tr(room.fixtures+(room.fixtures===1?' light':' lights'),'조명 '+room.fixtures+'개',room.fixtures+'灯'))
 setText('readRoom','R'+room.id)
 setText('readCount',s.lost?tags[0][2]:ppl(s.people))
 setText('readCO2','CO₂ '+ppm(s.co2))
 setText('readACH',s.ach+' ACH')
 $('readACH').title=tr('Air changes per hour','시간당 환기 횟수','1時間当たりの換気回数')
 values(s).forEach((v,i)=>setText('m'+i,v))
 const light=Math.round(s.watts)+' W',air=s.ach+' ACH'
 setText('watt',light);setText('ach',air)
 const daylight=Math.round(s.daylight*100)+'%'
 const msg=[
 s.lost?tr('Both counters are offline. Vacancy is unconfirmed.','두 계수기의 신호가 끊겨 빈방인지 알 수 없습니다.','両カウンターが停止し、無人とは判断できません。'):s.people?tr('Two simulated counters agree. Check how this changes lighting and ventilation.','두 모의 계수기의 인원이 일치합니다. 조명과 환기 변화를 확인하세요.','模擬カウンターの人数が一致。調光と換気の変化をご覧ください。'):tr('Both counters read zero. A booking holds the lights at 30% under automatic control.','두 계수기 모두 0명입니다. 자동 제어 시 예약이 남아 있으면 조명을 30%로 유지합니다.','両方とも0人です。自動制御では予約中は照明を30%に保ちます。'),
 tr('Daylight input '+daylight+'. ','자연광 보정값 '+daylight+'. ','昼光補正値 '+daylight+'。')+(!policy.smart?tr('Fixed at full output.','전등을 모두 최대 출력으로 유지합니다.','全灯を最大出力で維持します。'):s.lost?tr('Dimming is suspended.','감광을 보류합니다.','調光を保留します。'):s.people?tr('More daylight reduces light output.','자연광이 강할수록 출력을 줄입니다.','昼光が強いほど出力を抑えます。'):s.reserved?tr('Dimmed while waiting.','예약 대기 중 감광합니다.','予約待機中は減光します。'):tr('Empty and unbooked. Lights off.','빈방에 예약이 없어 소등합니다.','無人で予約もないため消灯します。')),
 tr('With fixed ventilation at 0.5 ACH: ','고정 환기(시간당 0.5회)라면 ','固定換気（毎時0.5回）の場合 ')+ppm(s.baseCO2)+'. '+tr('Current air changes per hour: ','현재 시간당 환기 횟수 ','現在の毎時換気回数 ')+s.ach+'.',
 s.returned?tr('No one arrived in 10 minutes. The room is free for another booking.','10분간 입실이 없어 예약을 해제했습니다. 다른 팀이 예약할 수 있습니다.','10分間入室がなかったため、予約を解除しました。'):s.lost?tr('Do not release a room without a reliable count.','인원이 불확실해 예약을 유지합니다.','人数が不明なため予約を維持します。'):s.reserved?tr('Reserved until ','예약 종료 시각 ','予約終了 ')+clock(t-t%60+60):tr('No active booking.','현재 예약이 없습니다.','現在予約はありません。')
 ]
 const tip=s.lost?tr('Signal loss · R52','R52 신호 끊김','R52 通信断'):tr('Selected room · ','선택 공간 · ','選択中の部屋 · ')+captions[layer]
 const conditioning=s.hvac>0?tr('Heating','난방','暖房'):tr('Cooling','냉방','冷房')
 const load=policy.conditioning?conditioning+' '+(Math.abs(s.hvac)/1000).toFixed(2)+' kW':tr('HVAC off','냉난방 끔','空調なし')
 setText('thermal',!policy.conditioning?load:s.hvac===0?tr('Idle','대기','待機'):tr('Thermal · ','열출력 · ','熱出力 · ')+load)
 msg[4]=tr('Room heat gains ','실내 유입 열량 ','室内熱取得 ')+Math.round(s.gains)+' W · '+tr('Without heating or cooling ','냉난방이 없다면 ','空調なしの場合 ')+s.freeTemp.toFixed(1)+' °C'
 const detail='<b>'+tip+'</b>'+msg[layer]
 if($('explain').innerHTML!==detail)$('explain').innerHTML=detail
 const prompt=s.lost?tr('Assign a field check, then simulate repair.','점검을 배정하고 복구를 실행해 보세요.','点検を依頼し、復旧を試してください。'):
 layer===4?tr('Compare the solid temperature trace with the dashed unconditioned room.','실내 온도 실선과 냉난방을 끈 경우의 점선을 비교하세요.','室温の実線と空調なしの破線を比較してください。'):
 layer===3?tr('Toggle automatic release to compare a booked room with an unused one.','예약 자동 해제를 껐다 켜고, 예약 상태와 조명 출력을 비교하세요.','自動解除を切り替えて予約状態と照明出力を比較します。'):
 layer===1?tr('Compare light output with dimming on and off.','감광을 껐다 켜고 방의 조명 전력과 하루 사용량을 비교하세요.','調光を切り替え、部屋の電力と1日の使用量を比較します。'):
 layer===2?tr('Toggle ventilation and compare CO₂ in the same room.','환기 조절을 껐다 켜고 같은 방의 CO₂를 비교하세요.','換気制御を切り替えて同じ部屋のCO₂を比較します。'):
 tr('Pick a scene, then select a colored room or a metric.','장면을 고른 뒤 색이 있는 방이나 재실·조명·공기질·예약 지표를 눌러 보세요.','場面を選び、色の付いた部屋や指標を押してみましょう。')
 setText('prompt',prompt)
 energyDesk(s)
 if(task&&t<task)task=0
 const fault=run.history.get(52)[t].lost
 const repaired=policy.repair!==null&&t>=policy.repair
 $('steady').hidden=fault||repaired; $('incident').hidden=!fault&&!repaired
 $('incident').classList.toggle('done',repaired)
 $('fix').hidden=repaired
 $('incident').querySelector('span').textContent=repaired?tr('R52 · Signal restored ','R52 · 신호 복구 완료 ','R52 · 復旧済み ')+clock(policy.repair):task?tr('R52 · Check assigned ','R52 · 점검 배정 ','R52 · 点検依頼 ')+clock(task):tr('R52 · Sensor outage','R52 · 센서 이상','R52 · センサー異常')
 setText('fix',task?tr('Simulate repair','복구 모의 실행','復旧を試す'):tr('Assign check','점검 배정','点検を依頼'))
 $('legend').innerHTML=tags[layer].map((v,i)=>'<span><i style="background:'+palette[layer][i]+'"></i>'+v+'</span>').join('')
 const inside=$('zoom').textContent==='−'
 $('zoom').setAttribute('aria-pressed',inside)
 $('zoom').dataset.view=inside?tr('Floor','층 보기','フロア'):tr('Room','실내','室内')
 showSky();climateView()
 map.draw({room,stack,run,t,layer,colors,unit:r=>values(r)[layer]})
}
function investment(){
 const invalid=fields.some(([id])=>!$(id).validity.valid)
 $('idlePanel').hidden=invalid
 if(invalid){$('balance').replaceChildren();$('profit').textContent=tr('Enter a valid value in each field.','입력 범위를 확인하세요.','入力範囲を確認してください。');$('compare').replaceChildren();return}
 const [cost,price,days,service,,,rate]=fields.map(([id])=>+$(id).value)
 const report=consumption()
 const baseline=report.daily.reference.total
 const used=report.daily.active.total
 const saved=baseline-used
 showEnergy();showReview()
 const {gross,net,cash,npv,payback}=economics(saved,cost,price,days,service,rate)
 const metrics=[
 [tr('Annual electricity savings','연간 전력 절감량','年間電力削減量'),fmt(saved*days)+' kWh'],
 [tr('Annual bill reduction','연간 전기료 절감','年間電気料金削減額'),money(gross)],
 [tr('Net savings / year','연 순절감액','年間純削減額'),money(net)],
 [tr('Simple payback','단순 회수 기간','単純回収期間'),payback===null?tr('No payback','회수 불가','回収不可'):payback.toFixed(1)+tr(' yr','년','年')]
 ]
 $('compare').innerHTML=metrics.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')
 const low=Math.min(...cash,0),high=Math.max(...cash,0),y=v=>30+140*(high-v)/(high-low||1),x=i=>42+i*105
 const line=cash.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ')
 const stroke=npv<0?'#b14d25':'#05756a'
 const divisor=Math.max(Math.abs(low),Math.abs(high))>=1e8?1e6:1000
 const plot='<svg role="img" aria-label="'+tr('Discounted cash flow','누적 할인 현금흐름','累積割引キャッシュフロー')+'" viewBox="0 0 610 214"><path d="M12 '+y(0)+'h586" stroke="#839ca8" stroke-dasharray="4 4"/><path d="'+line+'" fill="none" stroke="'+stroke+'" stroke-width="3"/>'+cash.map((v,i)=>'<circle cx="'+x(i)+'" cy="'+y(v)+'" r="5" fill="'+stroke+'"/><text x="'+x(i)+'" y="'+(y(v)-12)+'">'+money(v/divisor)+'</text><text x="'+x(i)+'" y="202">'+i+tr(' y','년','年')+'</text>').join('')+'</svg>'
 $('profit').innerHTML='<h2>'+tr('Five-year net present value','5년 순현재가치','5年間の正味現在価値')+'</h2><strong style="color:'+stroke+'">'+money(npv)+'</strong><p>'+(divisor===1000?tr('Cumulative discounted cash flow · ₩ thousands','누적 할인 현금흐름 · 천 원','累積割引キャッシュフロー · 千ウォン'):tr('Cumulative discounted cash flow · ₩ millions','누적 할인 현금흐름 · 백만 원','累積割引キャッシュフロー · 百万ウォン'))+'</p>'+plot+'<b>'+tr('Daily electricity','하루 소비 전력량','1日の消費電力量')+'</b><p>'+$('baseType').selectedOptions[0].textContent+' '+baseline.toFixed(2)+' kWh → '+tr('Selected settings','현재 설정','現在の設定')+' '+used.toFixed(2)+' kWh ('+Math.abs(saved/baseline*100).toFixed(1)+'% '+(saved<0?'↑':saved>0?'↓':'=')+')</p><button id="compareMode">'+(policy.smart?tr('Compare without dimming','감광 없이 비교','調光なしと比較'):tr('Enable smart dimming','자동 감광 적용','自動調光に切替'))+'</button>'
 $('compareMode').onclick=()=>{policy.smart=!policy.smart;$('smart').checked=policy.smart;recompute();investment()}
}
function init(){
 setText('help',tr('Guide','체험 안내','ガイド'))
 setText('sim',tr('Simulation','모의 운영','シミュレーション'))
 $('guide').innerHTML='<b>'+tr('Start with the no-show at 10:14.','10시 14분 미사용 회의실부터 확인해 보세요.','10時14分の未使用の会議室から始めましょう。')+'</b>'+tr('Turn release off and on. Watch room R52 go from dimmed to off. Select a metric to recolor the floor, then open Investment to compare a full day.','예약 해제를 껐다 켜면서 R52 조명이 감광에서 소등으로 바뀌는지 보세요. 지표를 누르면 도면 색상이 바뀝니다. 건물주 화면에서 하루 기준 비용을 비교하세요.','予約解除を切り替え、R52が減光から消灯に変わる様子を確認。指標を選ぶと図面の色が変わります。投資分析で1日の費用を比較できます。')
 $('help').setAttribute('aria-controls','guide')
 $('help').setAttribute('aria-expanded','false')
 $('guide').append(document.createElement('p'))
 $('guide').lastChild.textContent=tr('Room opens a cutaway. The dashed strokes indicate modeled conditioning or ventilation, without resolving air flow. ','실내 버튼을 누르면 벽을 걷어낸 입체도가 열립니다. 점선은 냉난방·환기 작동을 보여 주는 표시이며 실제 기류 해석은 아닙니다. ','室内ボタンで断面図を開きます。破線は空調や換気の作動を示す模式表示です。')+tr('In Energy & investment, select an hourly bar to compare electricity. Open its largest load to find the room in 3D.','에너지·투자 분석에서 시간별 막대를 누르세요. 최대 부하 공간을 열면 해당 시각에 전력을 가장 많이 쓰는 방을 입체도로 확인할 수 있습니다.','エネルギー・投資分析で時間帯の棒を選択。最大負荷の部屋を開くと、その時刻に最も電力を使う部屋が3Dで表示されます。')
 $('help').onclick=()=>{$('guide').hidden=!$('guide').hidden;$('help').setAttribute('aria-expanded',String(!$('guide').hidden))}
 $('lang').onchange=()=>{
  const l=$('lang').value
  try{
   localStorage.setItem('labs-language',l)
   const values=fields.map(([id])=>$(id).value)
   sessionStorage.setItem('operations-view',JSON.stringify({t,layer,id:room.id,stack,base:$('baseType').value,values,policy,task}))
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
 tabs('metrics',captions.map((v,i)=>'<small>'+v+(i===1?'<em id="watt"></em>':i===2?'<em id="ach"></em>':i===4?'<em id="thermal"></em>':'')+'</small><b id="m'+i+'"></b>'),i=>{layer=i;render()})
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
 $('rules').innerHTML=rules.map(([key,name])=>'<label>'+name+'<input type="checkbox" id="'+key+'" role="switch"></label>').join('')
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
 setText('steady',tr('R52 · Both counters online','R52 · 재실 센서 2대 정상','R52 · 在室センサー2台正常'))
 setText('toYear',tr('Compare 12 months of recorded weather →','12개월 실측 날씨로 비교하기 →','12か月の気象記録で比較 →'))
 $('toYear').onclick=()=>mode(2)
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
 $('inputs').innerHTML='<h2>'+tr('Cost and efficiency','비용·효율 가정','費用と効率の前提')+'</h2>'+'<label>'+tr('Baseline','비교 기준','比較基準')+'<select id="baseType"><option value="schedule">'+tr('Booking hours','예약 시간 점등','予約時点灯')+'</option><option value="full">'+tr('All day','종일 점등','終日点灯')+'</option></select></label>'+fields.map(([id,k,v,min,max])=>'<label><span>'+k+'</span><input required type="number" min="'+min+'" max="'+max+'" step="'+(id==='days'?1:'any')+'" value="'+v+'" id="'+id+'"></label>').join('')+'<button id="default">'+tr('Reset assumptions','기본값 복원','初期値に戻す')+'</button>'
 $('delta').onclick=()=>{inspectHour=Math.min(10,Math.floor(t/60));mode(1);window.scrollTo(0,0)}
 $('inputs').oninput=investment
 $('baseType').onchange=investment
 $('default').onclick=()=>{$('baseType').value='schedule';for(const [id,,v] of fields)$(id).value=v;investment()}
 setText('limits',tr('Booking hours uses full lighting throughout original bookings. All day keeps every fixture on from 08:00 to 19:00. Each baseline replays the effect of lamp heat on heating and cooling with the same occupancy, weather and ventilation. Electrical input equals delivered heat or cooling divided by the respective COP. The peak is the highest one-minute average. Repeating this day at a flat example price excludes fan and pump power, demand charges and tax.','예약 시간 점등은 원래 예약된 시간에, 종일 점등은 08~19시에 조명을 최대로 켭니다. 각 기준에서 조명 발열에 따른 냉난방 변화를 다시 계산합니다. 재실·날씨·환기 조건은 같습니다. 냉난방 열출력을 각각의 성능계수(COP)로 나눠 소비전력으로 환산합니다. 최대 전력은 1분 평균의 최댓값입니다. 같은 하루를 반복하고 예시 단가를 적용하며 팬·펌프 전력, 기본요금, 세금은 제외합니다.','予約時点灯は元の予約中、終日点灯は8〜19時に全灯を最大出力にします。在室・天気・換気を揃え、照明の発熱による冷暖房負荷の変化を基準ごとに再計算します。冷暖房の熱出力を各成績係数（COP）で割って消費電力に換算します。最大電力は1分平均の最大値です。同じ1日と仮の単価を繰り返し適用し、送風機・ポンプの電力、基本料金と税は含みません。'))
 $('about').querySelector('summary').textContent=tr('What is real and how are results calculated?','실제 데이터와 모의 운영의 차이 · 계산 방법','実データとシミュレーションの違い・計算方法')
 setText('methods',tr('TalTech IFC outlines, walls and openings cover 115 spaces. Only the 24 colored rooms are modeled. People, fixtures, height, default weather, reservations and faults are synthetic. Two simulated counters must agree. Unknown occupancy holds lights at full output and prevents release. A 30 W light scales linearly with output. A single well-mixed volume per room uses 420 ppm outdoors, 3 m height, 0.005 L/s of CO₂ per occupant and 0.5, 3 or 6 air changes per hour. The 920 ppm control trigger is an example. No live devices. Repair and task actions last only in this tab until reload.','탈린공대 IFC에서 115개 공간의 윤곽·벽·개구부를 가져왔습니다. 색을 입힌 24개 공간만 계산합니다. 인원·조명 배치·높이·기본 날씨·예약·장애는 모의 조건입니다. 두 계수기가 일치해야 인원을 확정하며 신호 미상 시 자동 소등과 예약 해제를 보류합니다. 조명 한 개의 최대 전력은 30 W이며 출력에 비례합니다. 방마다 공기가 고르게 섞인다고 가정하고 외기 420 ppm, 높이 3 m, 1인당 CO₂ 발생량 0.005 L/s, 시간당 환기 0.5·3·6회를 적용합니다. 920 ppm은 모의 제어 기준입니다. 실제 설비와 연결되지 않으며 점검과 복구는 새로고침 시 초기화됩니다.','TalTechのIFCに基づく115区画のうち、色付きの24室のみを計算。人数、照明配置、高さ、初期の天候、予約、障害は模擬条件です。カウンター2台が一致しない場合は消灯と予約解除を保留。1灯30 Wで出力に比例すると仮定します。各室は完全混合、外気420 ppm、高さ3 m、1人あたりCO₂発生量0.005 L/s、毎時換気回数0.5・3・6回。920 ppmは制御例です。実機接続はなく、再読み込みで作業と復旧はリセットされます。'))
 const links=['occupancy-engine/','building-gym/lighting/studio.html','building-failure-lab/air-replay/','room-intelligence/campus/twin/']
 $('related').innerHTML=links.map((path,i)=>'<a href="https://labs.atrn.ai/demo/'+path+'?lang='+lang+'">'+[captions[0],captions[1],tr('Air quality · PM₂.₅','공기질 · PM₂.₅','空気質 · PM₂.₅'),captions[3]][i]+' →</a>').join('')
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
   fields.forEach(([id],i)=>{if(typeof prev.values?.[i]==='string')$(id).value=prev.values[i]})
  }
 }catch{}
 setupEnvironment();showSky();graph();mode(url.searchParams.get('role')==='portfolio'?3:url.searchParams.get('role')==='year'?2:url.searchParams.get('role')==='owner'?1:0)
}
let darkMode=false
try{darkMode=localStorage.getItem('labs-theme')==='dark'}catch{}
setOpsTheme(darkMode)
window.addEventListener('storage',e=>{if(e.key==='labs-theme')setOpsTheme(e.newValue==='dark')})
init()
