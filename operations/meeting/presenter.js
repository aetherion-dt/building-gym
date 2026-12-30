'use strict'
;(()=>{
 const T=tr
 const icon=(s,w=18)=>'<svg viewBox="0 0 24 24" width="'+w+'" height="'+w+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+s+'"/></svg>'
 const icons={
  back:'M20 12H4m7-7-7 7 7 7',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  play:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14',reset:'M4 10a8.4 8.4 0 1 1 1.5 7M3 4v7h7',
  live:'M2 12h5l3-7 4 14 3-7h5',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M19 5l-1.4 1.4M6.4 17.6 5 19',
  meta:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5M12 7v.4',
  cube:'M3 7l9-5 9 5v10l-9 5-9-5zM12 22V12L3 7m9 5 9-5',
  close:'M6 6l12 12M6 18 18 6',adjust:'M3 7h8m4 0h6M3 17h3m5 0h10M11 4h4v6h-4zM6 14h5v6H6z',
  group:'M14 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 20v-2a7 4 0 0 1 14 0v2M17 5a3 3 0 0 1 0 6m2 4a4 4 0 0 1 3 4',
  bulb:'M8 17v-2a7 7 0 1 1 8 0v2zM10 21h4',temp:'M9 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0M12 9v8',
  air:'M3 8h11a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M3 16h9a2 2 0 1 1-2 2',
  go:'M3 12h17m-7-7 7 7-7 7',down:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4'
 }
 const button=(id,name,shape='',labelOnly=false)=>'<button type="button" id="mt'+id+'" aria-label="'+name+'" title="'+name+'">'+(shape?icon(icons[shape]):'')+(labelOnly?'':'<span>'+name+'</span>')+'</button>'
 const select=(id,label,options)=>'<select id="mt'+id+'" aria-label="'+label+'">'+options.map(([key,value])=>'<option value="'+key+'">'+value+'</option>').join('')+'</select>'
 const rows=(id,a)=>'<div class="mtTabs" id="mt'+id+'">'+a.map((s,i)=>'<button data-n="'+i+'" type="button">'+s+'</button>').join('')+'</div>'
 const labels={
  title:T('Inside a meeting room','회의실 운영 체험','会議室の運用体験'),
  ops:T('Operations','운영실','運用画面'),
  people:T('People','재실','在室'),lights:T('Lights','조명','照明'),
  temp:T('Room','실온','室温'),smart:T('Automatic','자동 제어','自動制御'),fixed:T('Schedule','시간 제어','時間制御'),
  heat:T('Heating','난방','暖房'),cool:T('Cooling','냉방','冷房'),power:T('Lights + HVAC','조명 + 냉난방','照明と空調'),
  chip:T('Simulation','모의 운영','試算'),scenario:T('Scenario','상황 선택','シナリオ'),
  info:T('Inputs & limits','데이터와 한계','データと前提'),settings:T('Conditions','조건 변경','条件変更'),
  report:T('Energy report','절감 보고서','電力レポート'),
  close:T('Close','닫기','閉じる'),current:T('Now','현재','現在'),
  guest:T('Tenant','입주사 직원','テナント社員'),owner:T('Owner','건물주','オーナー'),desk:T('Operator','관리자','管理者'),
  lost:T('Unknown','미상','不明'),play:T('Play','재생','再生'),pause:T('Pause','정지','停止'),
  restart:T('From start','처음부터','最初から'),sum:T('Total','합계','合計'),
  lamp:T('Fixture','조명','照明'),light:T('Lighting','조명','照明'),air:T('Airflow','공기 흐름','気流'),
  all:T('Room','실내','室内'),time:T('Simulation time','모의 시각','シミュレーション時刻'),
  powerNow:T('Input power','소비전력','消費電力'),solar:T('Weather record','기상 기록','気象記録'),
  history:T('Hourly record','시간별 기상 관측','毎時の気象記録'),
  mins:T(' min','분','分'),cold:T('Winter','겨울','冬'),
  fixture:T('Fixture selection','조명 선택','照明の選択'),
  shift:T('Occupied temperature gap','재실 중 최대 온도 차이','在室時の最大温度差')
 }
 const daylight={
  title:T('Window & blind','창과 블라인드','窓とブラインド'),
  direction:T('Window direction','창 방향','窓の向き'),
  blind:T('Blind transmission','블라인드 투과율','ブラインド透過率'),
  base:T('Base','원안','基準'),variant:T('Trial','변경안','変更案'),
  hvac:T('HVAC','냉난방','空調'),
  plan:T('Base · 275° open','원안 · 275° 완전 개방','基準・275°全開'),
  bearing:['IFC',T('N','북','北'),T('E','동','東'),T('S','남','南'),T('W','서','西')]
 }
 const scenarios=[['regular',T('Team meeting','팀 회의','チーム会議')],['lost',T('Signal loss','재실 신호 누락','在室信号の欠測')],['absent',T('No arrivals','예약 후 미입실','予約後の未入室')]]
 const modes=[['work',T('Work','업무','作業')],['present',T('Present','발표','発表')],['bright',T('Bright','밝게','明るく')]]
 const weathers=[[0,T('July · sun','7월 · 일조','7月・日照あり')],[1,T('July · no sun','7월 · 일조 없음','7月・日照なし')],[2,labels.cold]]
 const groupLabels=[labels.people,labels.lights,labels.temp,'CO₂']
 const $m=k=>document.getElementById('mt'+k)
 const entry=document.createElement('button')
 entry.id='meetingOpen';entry.type='button';entry.setAttribute('aria-haspopup','dialog')
 entry.innerHTML=icon(icons.cube)+labels.title
 document.querySelector('.heading .title').insertBefore(entry,document.getElementById('standbyOpen'))
 const d=document.createElement('dialog')
 d.id='meetingStudio';d.translate=false;d.setAttribute('aria-labelledby','mtTitle')
 d.innerHTML=`
 <div class="mtShell">
 <div class="mtTop">
  <div class="mtName">${button('Back',labels.ops,'back')}<h2 id="mtTitle">${labels.title}</h2><small>${labels.chip}</small></div>
  ${rows('Roles',[labels.desk,labels.guest,labels.owner])}
  <div class="mtTools">
   ${button('Info',labels.info,'meta',true)}
   ${select('Lang',T('Language','언어','言語'),[['ko','한국어'],['en','EN'],['ja','日本語']])}
   ${button('Close',labels.close,'close',true)}
  </div>
 </div>
 <div class="mtSpace">
  <div class="mtViewport">
   <div class="mtBar">
    <div class="dcEntry"><b>TalTech <i>/</i> 1F <i>/</i> R52</b><button id="mtDay" aria-controls="mtDayPanel" aria-expanded="false"></button></div>
    <div class="mtMode">${rows('Layer',[labels.all,labels.light,labels.air])}${button('Plan','2D')}</div>
   </div>
   <div id="mtWorld">
    <canvas id="mtScene" tabindex="0"></canvas>
    <canvas id="mtPlanView" tabindex="0" hidden></canvas>
    <div class="mtTime"><span>${labels.time}</span><strong id="mtClock"></strong><small id="mtState"></small></div>
    <div id="mtCompass" aria-hidden="true"><span>N</span><i></i></div>
    <div class="mtNav">${button('Near',T('Zoom in','확대','拡大'),'plus',true)}${button('Far',T('Zoom out','축소','縮小'),'minus',true)}${button('Reset',T('Reset view','기본 시점','初期視点'),'reset',true)}</div>
    <div id="mtBeacon" hidden></div>
    <div id="mtWipe" hidden>
     <div class="mtWipeHead" aria-hidden="true"><b id="mtBefore"></b><b id="mtAfter"></b></div>
     <div class="mtSeam"><span aria-hidden="true">↔</span>
      <input type="range" id="mtCut" min="8" max="92" value="50" aria-label="${T('Compare lighting · move divider','조명 비교 · 경계선 이동','照明を比較・境界線を移動')}">
     </div>
    </div>
    <div class="mtExperiments">
     <button id="mtCompare" aria-pressed="false"></button>
     ${button('Window',daylight.title,'sun')}
    </div>
    <div id="mtDayChoice" hidden></div>
    <div id="mtLoading" role="status"></div><div id="mtProgress" hidden><i></i></div>
   </div>
   <div class="mtContext">
    <div class="mtWeather">${icon(icons.sun,19)} <div><b id="mtWeather"></b><span id="mtDate"></span></div></div>
    <div id="mtSceneInfo"></div>
   </div>
  </div>
  <div class="mtPanel" id="mtDayPanel" hidden></div>
  <div class="mtPanel" id="mtStandard">
   <div class="mtStory">
    <div class="mtSituation">${select('Story',labels.scenario,scenarios)} ${button('Guide',T('45 s tour','45초 시연','45秒体験'),'play')}<button id="mtHint" aria-haspopup="dialog">${T('Help','안내','解説')}</button>${button('Options',labels.settings,'adjust',true)}</div>
    <div class="mtReason"><b id="mtReason"></b><p id="mtNote"></p></div>
   </div>
   <div class="mtMetrics">${groupLabels.map((title,i)=>'<button class="mtMetric" id="mtMeasure'+i+'"><span>'+icon(icons[['group','bulb','temp','air'][i]],15)+title+'</span><b id="mtValue'+i+'"></b><svg viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true" id="mtSpark'+i+'"></svg></button>').join('')}</div>
   <div class="mtActions">
    <div id="mtOperator">${rows('Policy',[labels.fixed,labels.smart])}</div>
    <div id="mtEmployee" hidden>${rows('Mode',modes.map(a=>a[1]))}${button('Extend',T('Extend 15 min','15분 연장','15分延長'))}</div>
    <div id="mtOwner" hidden></div>
    <div class="mtImpact"><div><small id="mtImpactTitle"></small><strong id="mtDelta"></strong></div>${button('Report',labels.report,'go')}</div>
   </div>
  </div>
  <div class="mtPanel" id="mtSunPanel" hidden>
   <div class="mtSunSetup">
    <div class="mtSunHead"><b>${labels.smart} · ${labels.chip}</b>${select('Record',labels.solar,weathers)}</div>
    <div class="mtSunField"><span id="mtDirection">${daylight.direction}</span>${rows('Facing',daylight.bearing)}</div>
    <div class="mtSunField"><span id="mtTransmission">${daylight.blind}</span>${rows('Blind',meetingTrial.shades.map(x=>x+'%'))}</div>
   </div>
   <div class="mtSunTotals">
    <div class="mtSunHead"><b>${T('110 min','110분 전력량','110分の電力量')}</b><small>${daylight.plan}</small></div>
    <div class="mtSunLedger" aria-live="polite" aria-atomic="true">
     <span>Wh</span><span>${daylight.base}</span><span>${daylight.variant}</span><span>${T('Change','증감','差')}</span>
     ${[labels.light,daylight.hvac,labels.sum].map((name,i)=>'<b>'+name+'</b><span id="mtBase'+i+'"></span><span id="mtTest'+i+'"></span><b id="mtDiff'+i+'"></b>').join('')}
    </div>
    <p id="mtFinding"></p>
   </div>
   <div class="mtSunLinks">${button('Original',T('View original','원안 보기','基準を表示'),'reset')}<a id="mtTwin"></a></div>
  </div>
 </div>
 <div class="mtTimeline">
  <div class="mtControl">
   <div class="mtPlayback">
    ${button('Play',labels.play,'play')}${button('Restart',labels.restart,'reset',true)}
    ${select('Speed',T('Playback speed','재생 속도','再生速度'),[[1,'1×'],[2,'2×'],[4,'4×']])}
   </div>
   <div class="mtLegend"><b id="mtPower"></b><span id="mtRef"></span><span id="mtAuto"></span></div>
  </div>
  <div id="mtDayStrip" hidden></div>
  <div class="mtLine">
   <svg id="mtChart" viewBox="0 0 1100 74" preserveAspectRatio="none" aria-hidden="true"></svg>
   <input id="mtSeek" min="0" max="110" type="range" step="1" aria-label="${labels.time}">
  </div>
  <div class="mtAxis" aria-hidden="true"><span>14:45</span><span>15:15</span><span>15:40</span><span>16:05</span><span>16:35</span></div>
  <div id="mtHourTools">
   <button id="mtBest"></button><button id="mtWorst"></button><button id="mtOffset"></button>
   <button id="mtUnits"></button>
  </div>
  <div class="mtMarks" id="mtSteps"></div>
 </div>
 </div>
 <dialog id="mtSheet" aria-labelledby="mtSheetTitle">
  <div class="mtSheetHead"><h3 id="mtSheetTitle"></h3><button type="button" id="mtDates" aria-controls="mtDetail" hidden></button>${button('Dismiss',labels.close,'close',true)}</div>
  <div id="mtDetail"></div>
 </dialog>`
 document.body.append(d)
 $m('SceneInfo').innerHTML=button('Focus',labels.fixture)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const studio=$m('Scene'),plan=$m('PlanView'),world=$m('World')
 for(const c of [studio,plan])c.setAttribute('aria-label',T('R52. Select a light or drag to orbit.','R52 회의실. 조명을 선택하거나 드래그해 회전하세요.','R52会議室。照明を選択、ドラッグで回転。'))
 let series,settings,role,minute,simulation,layer,fixture,play,playingFrom
 let three,loading,flatMode,contextLost=false,positions=[],controller,activity,startTime,phase=0,prev=0
 let chartDirty=true,fraction=0,tour=null,compare=false,cut=.50,adoptReport=false,entryEpoch=0
 // In the window study the chart compares two automatic runs. Keep
 // the scheduled run intact for the standard report and the guided tour.
 let study=null,daily=null
 const reference=()=>study?study.original.smart:series.fixed
 const selectOn=(k,i)=>[...$m(k).children].forEach((q,n)=>q.setAttribute('aria-pressed',String(n===i)))
 const put=(k,s)=>{const o=$m(k);if(o.textContent!==s)o.textContent=s}
 const power=x=>fmt(x)+' W'
 const digits=(x,n=1)=>x.toLocaleString(lang,{minimumFractionDigits:n,maximumFractionDigits:n})
 const at=t=>clock(t+meetingTrial.start)
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
 const frame=()=>study?.preview?reference().frames[minute]:series[simulation?'smart':'fixed'].frames[minute]
 const selectLayer=i=>{if(i!==1)compare=false;layer=i;selectOn('Layer',i);update()}
 function option(key,label,values,picked){
  return '<label><span>'+label+'</span>'+select(key,label,values).replace('value="'+picked+'"','selected value="'+picked+'"')+'</label>'
 }
 function describe(f){
  if(f.count===null&&!simulation)return [labels.lost,T('The count is missing.','재실 신호가 끊겼습니다','在室信号が途切れました'),
   T('The timer follows the booking. Ventilation stays high until the signal returns.','조명은 예약 시간에 맞춰 켜집니다. 신호가 돌아올 때까지 환기를 강화합니다.','照明は予約の時刻に従い、信号が戻るまで換気を強めます。')]
  if(f.count===null)return [labels.lost,T('The count is missing.','재실 신호가 끊겼습니다','在室信号が途切れました'),T('Full lighting and extra ventilation stay on. A missing count cannot release the booking.','인원을 알 수 없어 조명을 최대로 켜고 환기를 늘렸습니다. 예약은 유지합니다.','照明を最大にし換気を強化します。人数不明の間は自動解放しません。')]
  if(minute>=90)return [T('Recovery','온도 복귀','温度復帰'),T('Compare the full interval.','실내 온도를 되돌리는 데 드는 전력도 비교하세요','復帰時の負荷も比較'),T('The thermostat returns to 22 °C. See how much each load contributed in the report.','냉난방 목표를 22°C로 되돌렸습니다. 보고서에서 항목별 전력량을 확인하세요.','空調目標は22°Cに戻ります。レポートで項目別の電力量を確認できます。')]
  if(f.standby)return [T('Standby','절전 중','節電中'),f.released!==null?T('The room is available again.','빈 회의실의 예약을 해제했습니다','会議室を解放しました'):T('Vacancy confirmed.','빈방으로 확인했습니다','空室を確認しました'),T('Lights off. The HVAC target broadens to 20–24 °C. Compare against the schedule.','조명을 끄고 냉난방 목표를 20~24°C로 넓혔습니다. 시간 제어와 비교해 보세요.','消灯し、空調目標を20～24°Cに緩和しました。時間制御と比べてください。')]
  if(minute<10)return [T('Booked','예약 완료','予約済み'),T('A meeting starts at 15:00.','오후 3시 회의가 잡혔습니다','15時から会議です'),T('Play the shift to see the lights and ventilation prepare the room.','재생을 누르면 회의 전에 환기와 조명이 어떻게 준비되는지 볼 수 있습니다.','再生すると会議前の換気と照明の準備が見られます。')]
  if(minute<14)return [T('Preparing','입실 준비','準備中'),T('Five minutes to go.','입실 전 조명을 준비합니다','入室前の点灯'),T('Compare the two lighting policies before anyone arrives.','시간 제어와 자동 제어를 바꾸며 대기 중인 조명의 전력을 비교하세요.','時間制御と自動制御を切り替えて待機中の照明電力を比べます。')]
  if(f.count===0){
   if(settings.story==='absent'&&minute<25)return [T('No arrivals','미입실','未入室'),T('Has anyone arrived?','아직 입실한 사람이 없습니다','まだ誰も来ていません'),T('Automatic control requires ten minutes of confirmed vacancy after 15:00.','자동 제어에서는 15시부터 10분 동안 입실한 사람이 없으면 예약을 해제합니다.','自動制御では15時から10分間空室を確認して予約を解放します。')]
   return [T('Vacant','빈방','空室'),simulation?T('Checking the room.','빈방인지 확인하고 있습니다','空室を確認中'):T('Following the timer.','예약 시간대로 제어합니다','予約時間に合わせて運転'),simulation?T('An unbroken vacancy is required. A new arrival resets the timer.','연속으로 빈방임을 확인합니다. 사람이 들어오면 대기 시간을 다시 셉니다.','空室の継続を確認します。再入室でタイマーをリセットします。'):T('Scheduled lights stay on until the booking ends. Try automatic control.','시간 제어는 예약 종료까지 조명을 켜 둡니다. 자동 제어로 바꿔 보세요.','時間制御では予約終了まで点灯します。自動制御に切り替えてください。')]
  }
  if(role===1)return [T('Meeting','회의 중','会議中'),T('Which light suits this meeting?','회의에 맞는 밝기를 고르세요','会議に合う明るさを選択'),T('Compare work and presentation modes, or extend the meeting by 15 minutes.','업무와 발표 모드의 밝기를 비교하거나, 회의를 15분 연장해 보세요.','作業と発表の明るさを比べたり、会議を15分延長したりできます。')]
  if(layer===2)return [T('Meeting','회의 중','会議中'),f.ach===6?T('Ventilation has increased.','환기량을 늘렸습니다','換気量が増えました'):T('How much air is moving?','환기량은 어떻게 달라질까요?','換気量はどう変化する？'),T('This model boosts air exchange at 700 ppm and resets below 650 ppm.','이 모의 실험에서는 CO₂가 700 ppm에 이르면 환기를 늘리고 650 ppm 아래로 내려가면 원래 환기량으로 되돌립니다.','このモデルは700 ppmで換気を強め、650 ppm未満で元に戻します。')]
  return [T('Meeting','회의 중','会議中'),T('Which lights can dim?','창가 조명을 얼마나 줄일까요?','窓側の照明をどこまで抑える？'),T('Select a ceiling light. Compare automatic dimming with the schedule at the same time.','천장 조명을 누르고 시간 제어와 자동 제어를 바꿔 같은 시각의 전력을 비교하세요.','天井の照明を選び、時間制御と自動制御で同時刻の電力を比べてください。')]
 }
 function overview2D(f,from=0,to=1){
  const w=plan.clientWidth,h=plan.clientHeight
  const ratio=Math.min(2,window.devicePixelRatio||1)
  if(!w||!h)return []
  if(plan.width!==Math.round(w*ratio)||plan.height!==Math.round(h*ratio)){plan.width=w*ratio;plan.height=h*ratio}
  const g=plan.getContext('2d')
  g.save()
  g.setTransform(ratio,0,0,ratio,0,0)
  g.beginPath();g.rect(w*from,0,w*(to-from),h);g.clip();g.clearRect(0,0,w,h)
  const room=meetingTrial.room,s=Math.min(w*.78/8.1,h*.88/8.97)
  const xy=([x,y])=>[w*.515+(x+17.1)*s,h*.49-(y-2.36)*s]
  g.beginPath()
  for(const p of room.p)g.lineTo(...xy(p))
  g.closePath();g.fillStyle='#f6efe2';g.fill()
  g.lineWidth=3;g.strokeStyle='#536575';g.stroke()
  g.save();g.clip()
  for(let i=0;i<34;i++){
   g.fillStyle='#cfb48330';g.fillRect(...xy([-22,-2+i*.27]),10*s,1)
  }
  if(study||daily){
   // Project a 2.6 m window head onto the floor, clipped to the room.
   const r=Math.PI/180,sky=f.sky
   const facing=Math.cos((sky.az-meetingTrial.reference)*r)
   if(facing>0&&sky.light>0&&sky.cover<100){
    const depth=Math.min(12,2.6/Math.tan(sky.altitude*r))
    const dx=-Math.sin(sky.az*r)*depth,dy=-Math.cos(sky.az*r)*depth
    g.beginPath()
    for(const p of [[-21.25,-2],[-20.86,3.72],[-20.86+dx,3.72+dy],[-21.25+dx,-2+dy]])g.lineTo(...xy(p))
    g.fillStyle='rgba(255,252,198,'+(.88*f.blind*facing*(1-sky.cover/100))+')';g.fill()
   }
  }
  const pts=room.pts.map(xy)
  for(const [i,[x,y]] of pts.entries()){
   const q=f.points[i].output/100
   const fill=g.createRadialGradient(x,y,0,x,y,1.67*s)
   fill.addColorStop(0,'rgba(255,175,36,'+q+')');fill.addColorStop(1,'rgba(255,226,166,0)')
   g.fillStyle=fill;g.fillRect(x-1.7*s,y-1.7*s,3.4*s,3.4*s)
  }
  g.restore()
  g.fillStyle='#234d56'
  g.beginPath();g.roundRect(...xy([-19.4,1.5]),4.04*s,1.52*s,.39*s);g.fill()
  for(let n=0;n<8;n++){
   const [x,y]=xy([-18.89+Math.floor(n/2)*.98,n%2?1.92:-.42])
   g.beginPath();g.arc(x,y,.24*s,0,Math.PI*2);g.fillStyle=n<f.count?'#00816e':'#bec9c8';g.fill()
   g.strokeStyle='white';g.lineWidth=1.5;g.stroke()
  }
  g.lineCap='round';g.beginPath();g.moveTo(...xy([-21.25,-2]));g.lineTo(...xy([-20.86,3.72]));g.strokeStyle='#5babc4';g.lineWidth=5;g.stroke()
  if(f.blind<1){g.strokeStyle='#415870';g.lineWidth=5*(1-f.blind);g.stroke()}
  if(layer===2){
   for(let i=0;i<Math.ceil(f.ach/1.3);i++){
    const [x,y]=xy([-19.5+i*.62,3.55])
    g.beginPath();g.moveTo(x,y);g.lineTo(x,y+1.45*s)
    g.moveTo(x-.13*s,y+1.24*s);g.lineTo(x,y+1.45*s);g.lineTo(x+.13*s,y+1.24*s)
    g.lineWidth=2;g.stroke()
   }
  }
  for(const [i,[x,y]] of pts.entries()){
   g.beginPath();g.lineWidth=clamp(s*.145,4,9)
   g.moveTo(x-.37*s,y);g.lineTo(x+.37*s,y)
   g.strokeStyle=f.points[i].output?'#a96812':'#819098';g.stroke()
   g.lineWidth=2;g.strokeStyle=f.points[i].output?'#fff1c8':'#cfd6d8';g.stroke()
   if(i===fixture&&layer===1){g.beginPath();g.arc(x,y,.56*s,0,Math.PI*2);g.strokeStyle='#de7829';g.stroke()}
  }
  g.restore()
  return pts
 }
 function hit(x,y){
  if(!positions.length)return
  const dist=positions.map(([a,b])=>Math.hypot(a-x,b-y))
  const i=dist.indexOf(Math.min(...dist))
  if(dist[i]<Math.max(27,world.clientWidth*.052)){
   if(tour)endTour()
   fixture=i;selectLayer(1);pause()
  }
 }
 function walking(){
  if(!(play||tour)||reduced.matches)return null
  const f=frame()
  if(f.count==null||!f.count)return null
  const frames=series[simulation?'smart':'fixed'].frames
  const before=frames[minute-1]?.count,after=frames[minute+1]?.count
  if(before!=null&&before<f.count)return {i:f.count-1,t:fraction,outward:false}
  if(after!=null&&after<f.count)return {i:f.count-1,t:fraction,outward:true}
  return null
 }
 let travel=null
 function roomFrame(f){
  if(!daily||flatMode||!three||reduced.matches){travel=null;return daily?{...f,fullDay:true}:f}
  const now=performance.now()
  if(!travel)travel={value:f.blind,goal:f.blind}
  if(travel.goal!==f.blind)travel={start:now,from:travel.value,goal:f.blind}
  if(travel.start!==undefined){
   const t=Math.min(1,(now-travel.start)/380)
   travel.value=travel.from+(travel.goal-travel.from)*t*t*(3-2*t)
   if(t<1)requestFrame()
   else travel={value:f.blind,goal:f.blind}
  }
  return {...f,roller:travel.value,fullDay:true}
 }
 function draw(){
  if(!d.open||!series||!controller||document.hidden)return
  if(reduced.matches)travel=null
  const view=controller.view(),f=frame()
  const pair=compare?{fixed:series.fixed.frames[minute],smart:series.smart.frames[minute],cut}:null
  if(flatMode||!three){
   if(pair){
    overview2D(pair.fixed,0,cut)
    positions=overview2D(pair.smart,cut,1)
   }else positions=overview2D(f)
  }else positions=three.draw(view,roomFrame(f),fixture,['all','light','air'][layer],phase,walking(),pair)||[]
  $m('Compass').style.transform='rotate('+((flatMode||!three?0:-view.yaw)+f.rotation)+'deg)'
  const marker=$m('Beacon'),xy=positions[fixture]
  marker.hidden=compare||layer!==1||!xy||xy[0]<0||xy[1]<0||xy[0]>world.clientWidth||xy[1]>world.clientHeight
  if(!marker.hidden){
   const left=clamp(xy[0],58,world.clientWidth-65)
   marker.style.left=left+'px'
   marker.style.top=clamp(xy[1]-41,9,world.clientHeight-40)+'px'
   put('Beacon','L'+(fixture+1)+'  ·  '+f.points[fixture].output+'%')
  }
 }
 function animate(now){
  activity=null
  if(!d.open||document.hidden||$m('Sheet').open)return
  if(tour)advanceTour(now)
  else if(play){
   const time=clamp(playingFrom+(now-startTime)*Number($m('Speed').value)*(daily?15:1)/1000,0,series.duration)
   // Retain every minute at the base speed even if a busy GPU stalls.
   // An overdue frame is shown for at least one repaint before catching up.
   let t=Math.floor(time)
   if(!daily&&$m('Speed').value==='1'&&t>minute+1){
    t=minute+1
    startTime=now-(t-playingFrom)*1000
   }
   fraction=Math.min(.999,time-t)
   if(t!==minute){minute=t;update(true);prev=now}
   if(t===series.duration)pause()
  }
  if(now-prev>(walking()?31:66)){
   phase=reduced.matches?0:now*.001
   if(!flatMode&&three&&!reduced.matches&&three.ready())draw()
   prev=now
  }
  if(travel?.start!==undefined||tour||play||(!flatMode&&three&&!reduced.matches&&(frame().count||layer===2)))requestFrame()
 }
 function requestFrame(){
  if(!activity&&d.open&&!document.hidden&&!$m('Sheet').open)activity=requestAnimationFrame(animate)
 }
 function display(){
  const usePlan=flatMode||!three
  if(usePlan)travel=null
  studio.hidden=usePlan;plan.hidden=!usePlan
  $m('Plan').disabled=!three||contextLost
  $m('Plan').textContent=usePlan?'3D':'2D'
  $m('Plan').setAttribute('aria-label',usePlan?T('3D room','3D 실내','3D室内'):T('2D plan','2D 평면도','2D平面図'))
  $m('Plan').title=$m('Plan').getAttribute('aria-label')
  d.querySelector('.mtNav').hidden=usePlan
  draw();requestFrame()
 }
 async function mount(){
  if(!controller){
   controller=createOrbit(studio,{target:[-.15,.26,.98],yaw:25,pitch:49,span:[13.8,12.25],distance:21,panLimit:4,minPitch:17,perspective:true,fullTouch:true},draw,(_,p)=>hit(...p))
   plan.onclick=e=>hit(e.offsetX,e.offsetY)
   new ResizeObserver(draw).observe(world)
   studio.addEventListener('webglcontextlost',e=>{
    e.preventDefault();contextLost=true;pause();flatMode=true;display()
    put('Loading',T('3D paused · 2D plan','3D 중단 · 평면도 표시','3D停止中・平面図を表示'))
   })
   studio.addEventListener('webglcontextrestored',()=>{contextLost=false;put('Loading','');display()})
  }
  if(three){display();return}
  if(loading)return
  loading=true
  put('Loading',T('Preparing the 3D room…','3D 회의실을 준비하고 있습니다…','3D会議室を準備中…'))
  display()
  try{
   const module=await import('./room.js')
   three=module.makeStudio(studio,meetingTrial.room)
   put('Loading','')
   display();update()
  }catch(e){
   flatMode=true;display()
   put('Loading',T('3D unavailable · 2D plan','3D 이용 불가 · 평면도 표시','3D利用不可・平面図を表示'))
  }finally{loading=false}
 }
 function renderChart(){
  const chart=$m('Chart')
  const height=Math.max(series.smart.peak,reference().peak,1)
  const path=r=>r.frames.map((f,i)=>(i?'L':'M')+i*10+','+(70-65*f.power.total/height).toFixed(2)).join(' ')
  const a=path(reference()),b=path(series.smart)
  const missing=settings.story==='lost'?'<rect x="540" y="0" width="240" height="74" fill="url(#mtDataGap)"/>':''
  chart.innerHTML='<defs><linearGradient id="mtWash" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".21"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient><pattern id="mtDataGap" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9 9 0" stroke="#d67e4a" opacity=".4"/></pattern></defs>'+missing+
    '<path d="'+b+' L1100,74 H0 Z" fill="url(#mtWash)"/><path class="mtFixed" d="'+a+'"/><path class="mtSmart" d="'+b+'"/>'
  const stops=settings.story==='absent'?[T('Booking','예약','予約'),T('Lights on','점등','点灯'),T('Empty','미입실','未入室'),T('Release','예약 해제','解放'),T('Recovery','복귀','復帰')]:
   settings.story==='lost'?[T('Booking','예약','予約'),T('Entry','입실','入室'),T('Signal lost','누락','欠測'),T('Resumed','복구','復帰'),T('Standby','절전','節電')]:
   [T('Booking','예약','予約'),T('Entry','입실','入室'),T('Meeting','회의','会議'),T('Exit','퇴실','退室'),T('Standby','절전','節電')]
  if(series.stops[4]===90&&settings.story!=='absent')stops[4]=T('Recovery','복귀','復帰')
  $m('Steps').innerHTML=stops.map((t,i)=>'<button aria-label="'+t+' · '+at(series.stops[i])+'" data-n="'+i+'"><small>'+at(series.stops[i])+'</small><span>'+t+'</span></button>').join('')
  const rows=series[simulation?'smart':'fixed'].frames
  for(const [i,fn] of [(f=>f.count),(f=>f.power.lights),(f=>f.temperature),(f=>f.air)].entries()){
   const vals=rows.map(fn),ok=vals.filter(x=>x!=null),low=i<2?0:Math.min(...ok),high=Math.max(...ok)
   const y=x=>23-19*(x-low)/Math.max(.01,high-low)
   let pen=false,path=''
   for(const [j,x] of vals.entries()){
    if(x==null){pen=false;continue}
    path+=(pen?'L':'M')+(j/1.1).toFixed(2)+','+y(x).toFixed(2)
    pen=true
   }
   $m('Spark'+i).innerHTML='<path d="'+path+'"/><circle r="2.5"/>'
   $m('Spark'+i).getY=t=>vals[t]==null?null:y(vals[t])
  }
  chartDirty=false
 }
 const signed=(x,n=1)=>(Math.abs(x)<.5*10**-n?'':x>0?'+':'−')+digits(Math.abs(x),n)
 function update(repaint=true){
  if(!series||!d.open)return
  if(daily)return dayUpdate()
  if(chartDirty)renderChart()
  const f=frame(),story=tour?tour.chapters[tour.part].text:describe(f),left=reference().frames[minute].power,right=series.smart.frames[minute].power
  d.dataset.minute=minute
  put('Clock',at(minute));put('Reason',story[1]);put('Note',story[2]);put('State',story[0])
  put('Weather',digits(f.sky.temp)+' °C  ·  '+Math.round((100-f.sky.cover)*.6)+labels.mins+T(' sun',' 일조',' 日照'))
  put('Date',series.date+' · '+labels.history)
  const u=f.points[fixture]
  const chip=layer===1?('L'+(fixture+1)+' / 7  ·  '+u.output+'%  ·  '+digits(u.watts)+' W'):layer===2?f.ach+' ACH  ·  '+fmt(f.air)+' ppm':T('Drag to rotate','드래그로 회전','ドラッグで回転')
  put('Focus',layer===0&&(flatMode||!three)?T('Select a light','조명 선택','照明を選択'):chip)
  $m('Focus').disabled=layer!==1
  $m('Wipe').hidden=!compare
  $m('Compare').setAttribute('aria-pressed',String(compare))
  put('Compare',compare?T('Close split','비교 닫기','比較を閉じる'):T('Compare lights','조명 비교','照明比較'))
  if(compare){
   const a=series.fixed.frames[minute],b=series.smart.frames[minute]
   put('Before',labels.fixed+' · '+power(a.power.lights))
   put('After',labels.smart+' · '+power(b.power.lights))
   put('Focus','L'+(fixture+1)+'  '+a.points[fixture].output+'% → '+b.points[fixture].output+'%')
   put('Reason',T('Slide across the same room.','경계선을 좌우로 밀어보세요','境界線を左右に動かしてみましょう'))
   put('Note',T('Left is scheduled, right is automatic. Select a light to compare its output.','왼쪽은 시간 제어, 오른쪽은 자동 제어입니다. 조명을 누르면 같은 시각의 출력을 비교합니다.','左は時間指定、右は自動制御です。照明を選んで同時刻の出力を比較できます。'))
  }
  const numbers=[f.count===null?labels.lost:String(f.count)+T(' people','명','人'),power(f.power.lights),digits(f.temperature)+' °C',fmt(f.air)+' ppm']
  numbers.forEach((x,i)=>{
   put('Value'+i,x)
   const o=$m('Spark'+i),circle=o.querySelector('circle'),y=o.getY(minute)
   circle.setAttribute('r',y==null?0:2.55)
   circle.setAttribute('cx',minute/1.1);circle.setAttribute('cy',y||0)
  })
  put('Power',labels.power+' · '+power(f.power.total))
  put('Ref',(study?daylight.base:labels.fixed)+' '+power(left.total))
  put('Auto',(study?daylight.variant:labels.smart)+' '+power(right.total))
  if(study){
   put('State',(study.preview?daylight.base:daylight.variant)+' · '+story[0])
   put('Power',(study.preview?daylight.base:daylight.variant)+' · '+labels.power+' '+power(f.power.total))
   if(layer===1)put('Focus','L'+(fixture+1)+' · '+u.output+'% · '+labels.lights+' '+power(f.power.lights))
   const twin=$m('Twin')
   const target=study.preview?study.original.settings:settings
   const href='../lighting/twin.html?lang='+lang+'&space=52&lamp='+(fixture+1)+'&sun=1&bearing='+target.bearing+'&shade='+target.shade+'&record='+target.weather+'#inside'
   if(twin.getAttribute('href')!==href)twin.setAttribute('href',href)
   if(url.searchParams.get('lamp')!==String(fixture+1)){
    url.searchParams.set('lamp',fixture+1)
    setHash('meeting')
   }
  }
  put('ImpactTitle',T('Energy change','전체 시간 · 전력량 증감','全時間帯・電力量の差'))
  put('Delta',signed(-series.savings,1)+' Wh')
  $m('Delta').classList.toggle('more',series.savings<0)
  put('Owner',labels.fixed+' '+digits(series.fixed.wh.total)+' → '+labels.smart+' '+digits(series.smart.wh.total)+' Wh')
  selectOn('Policy',+simulation);selectOn('Roles',role);selectOn('Layer',layer)
  selectOn('Mode',modes.findIndex(x=>x[0]===settings.mode))
  $m('Operator').hidden=role!==0;$m('Employee').hidden=role!==1;$m('Owner').hidden=role!==2
  $m('Options').disabled=role===2
  $m('Story').value=settings.story;$m('Lang').value=lang
  $m('Extend').disabled=settings.story==='absent'
  $m('Extend').setAttribute('aria-pressed',String(settings.extend))
  const n=series.stops.reduce((a,t,i)=>minute>=t?i:a,0)
  selectOn('Steps',n)
  $m('Seek').value=minute
  $m('Seek').setAttribute('aria-valuetext',at(minute)+' · '+story[0])
  d.style.setProperty('--mtAt',100*minute/series.duration+'%')
  if(repaint||flatMode||!three||reduced.matches||!f.count)draw()
  requestFrame()
 }
 function showPanel(title,body){
  pause()
  $m('Dates').hidden=true
  $m('Dates').onclick=null
  put('SheetTitle',title)
  $m('Detail').innerHTML=body
  $m('Sheet').showModal()
  $m('Sheet').scrollTop=0
 }
 $m('Dismiss').onclick=()=>$m('Sheet').close()
 $m('Sheet').onclose=requestFrame
 $m('Hint').onclick=()=>{
  showPanel($m('Reason').textContent,'<p></p>')
  $m('Detail').firstElementChild.textContent=$m('Note').textContent
 }
 $m('Info').onclick=()=>daily?dailyInfo():showPanel(labels.info,
  '<b>TalTech · R52 · 55.33 m²</b><p>'+
  T('The room outline and windows use the SmartlivingEPC IFC. The furniture, seven 30 W lights, people, bookings and airflow are illustrative.','SmartlivingEPC 건물 도면의 방 윤곽과 창 위치를 썼습니다. 가구, 30 W 조명 7개, 재실 인원, 예약과 공기 흐름은 가상입니다.','部屋の輪郭と窓はSmartlivingEPCのIFCを使用。家具、30 Wの照明7台、人数、予約、気流は仮想です。')+
  '</p><p><a href="https://doi.org/10.5281/zenodo.15782433" target="_blank" rel="noopener">Veliskaki et al. (2025) · CC BY 4.0 ↗</a></p>'+
  '<b>'+series.date+' · Tallinn-Harku</b><p>'+
  T('Temperatures are interpolated. Sunshine uses the station’s hourly duration. Window direction and sun position drive a relative lighting demand. The model does not measure lux or predict a bill.','시간별 외기 온도를 분 단위로 보간했습니다. 일조 시간은 해당 한 시간 동안 해가 비친 분 수입니다. 창 방향과 해의 위치로 조명 출력을 추정합니다. 실제 조도나 전기요금은 측정하지 않습니다.','外気温は分単位に補間し、日照時間は毎時の観測値を使用。窓の向きと太陽の位置で照明出力を推定します。照度や料金の実測ではありません。')+
  '</p><p><a href="https://www.ilmateenistus.ee/kliima/ajaloolised-ilmaandmed/" target="_blank" rel="noopener">Keskkonnaagentuur · AJHARK01 ↗</a></p>'+
  '<b>'+daylight.title+'</b><p>'+T(
   'Both automatic runs use the same people and weather. The reference is 275° with the blind open. Transmission scales daylight and solar heat gain together. The shade position is illustrative. The lighting twin has its own clock and light model.',
   '같은 기상과 재실 조건에서 두 가지 자동 제어 결과를 비교합니다. 원안은 도면상 275° 창을 완전히 개방한 조건입니다. 투과율은 자연광과 일사열에 같은 비율로 적용합니다. 블라인드 높이는 예시이며 조명 트윈은 별도 시각과 조도 모형을 씁니다.',
   '同じ天候と在室条件で自動制御を比較します。基準は図面の275°で全開。透過率は自然光と日射熱に同じ比率で適用します。ブラインドの高さはイメージです。照明ツインでは別の時刻と照度モデルを使います。')+'</p>'+
  '<b>'+labels.power+'</b><p>'+assumptions()+'</p>'+
  '<a href="../lighting/twin.html?space=52&lang='+lang+'#inside">'+T('Explore wireless lighting','무선조명 트윈 보기','無線照明ツインを見る')+' →</a>')
 function assumptions(){
  return T('Both runs share ventilation and weather. Heating and cooling use constant COPs of 3 and 3.5. The last 20 minutes include recovery. Fan, pump and plug loads are excluded.','기상과 환기량은 두 방식이 같습니다. 난방과 냉방의 성능계수는 각각 3과 3.5로 고정했습니다. 마지막 20분은 온도 복귀 구간입니다. 팬·펌프·콘센트 전력은 제외했습니다.','両方式で天候と換気量は共通です。暖房と冷房のCOPは3と3.5に固定。最後の20分は温度の復帰を含みます。ファン、ポンプ、コンセントの電力は含みません。')
 }
 $m('Options').onclick=()=>{
  showPanel(labels.settings,'<div class="mtForm">'+
   option('Sky',labels.solar,weathers.map(([i,name])=>[i,meetingTrial.days[i]+' · '+name]),settings.weather)+
   option('Count',T('Attendees','참석 인원','参加人数'),[4,6,8].map(i=>[i,i+T(' people','명','人')]),settings.count)+
   option('Delay',T('Wait after exit','퇴실 후 대기','退室後の待機'),[3,5,10].map(n=>[n,n+labels.mins]),settings.delay)+
   '</div><p>'+T('Automatic release requires ten minutes without an arrival. Missing data interrupts vacancy detection.','예약 시작 후 10분 동안 아무도 들어오지 않으면 예약을 해제합니다. 신호가 끊기면 빈방 확인을 처음부터 다시 시작합니다.','未入室時は開始から10分間の空室確認で解放。信号が途切れると空室判定をやり直します。')+'</p>'+
   button('Apply',T('Recalculate','다시 계산','再計算'),'go'))
  $m('Count').disabled=$m('Delay').disabled=settings.story==='absent'
  $m('Apply').onclick=()=>{
   recalc({count:+$m('Count').value,delay:+$m('Delay').value,weather:+$m('Sky').value})
   $m('Sheet').close()
  }
 }
 function exportCSV(trial){
  const data=['scenario,date,time,strategy,people,co2_ppm,air_changes_per_h,outdoor_c,indoor_c,lighting_w,heating_w,cooling_w,cumulative_wh,L1_pct,L2_pct,L3_pct,L4_pct,L5_pct,L6_pct,L7_pct']
  for(const k of ['fixed','smart'])for(const f of trial[k].frames){
   data.push([trial.settings.story,trial.date,at(f.t),k,f.count??'',f.air,f.ach,f.sky.temp,f.temperature,f.power.lights,f.power.heat,f.power.cool,f.energy,...f.points.map(p=>p.output)].map(n=>typeof n==='number'?Math.round(n*10000)/10000:n).join(','))
  }
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([data.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
  link.download='R52-simulation-'+trial.date+'.csv'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),15000)
 }
 function enableDayComparison(){
  const toggle=$m('Dates'),detail=$m('Detail'),sheet=$m('Sheet')
  const open=T('Compare dates','기상별 비교','日別比較')
  const back=T('Summary','요약','概要')
  const summary=[...detail.children]
  let trials,chart,active=settings.weather
  function selectDay(i){
   active=i
   const trial=trials[i]
   const current=trial.smart.wh,base=trial.fixed.wh
   for(const row of chart.querySelectorAll('[data-day]'))row.setAttribute('aria-pressed',String(+row.dataset.day===i))
   const outside=trial.smart.frames.slice(0,-1).reduce((sum,f)=>sum+f.sky.temp,0)/trial.duration
   put('DateStamp',trial.date)
   put('OutsideMean',T('Avg. outside','평균 외기','平均外気温')+' '+digits(outside)+' °C')
   put('DateDelta',signed(-trial.savings)+' Wh')
   put('DateTotal',digits(base.total)+' → '+digits(current.total)+' Wh')
   for(const k of ['lights','heat','cool'])put('Change-'+k,signed(current[k]-base[k])+' Wh')
  }
  function build(){
   trials=meetingTrial.compareDays(series)
   const peak=Math.max(1,...trials.flatMap(q=>[q.fixed.wh.total,q.smart.wh.total]))
   const bar=(v,kind)=>'<span><i aria-hidden="true" style="width:'+100*v/peak+'%"></i><span class="mtSpoken">'+kind+' </span>'+digits(v)+'</span>'
   const rows=trials.map((trial,i)=>{
    const a=trial.fixed.wh.total,b=trial.smart.wh.total
    const stamp=trial.date.slice(5).replace('-','.')
    const weather=[T('Sunny','맑음','晴れ'),T('No sun','일조 없음','日照なし'),T('Winter','겨울','冬')][i]
    return '<button type="button" data-day="'+i+'"><span><b>'+stamp+'</b>'+weather+'</span>'+
      '<span class="mtStrips">'+bar(a,labels.fixed)+bar(b,labels.smart)+'</span>'+
      '<b>'+signed((b-a)*100/a)+'%</b></button>'
   }).join('')
   chart=document.createElement('div')
   chart.className='mtDateChart'
   chart.innerHTML='<small>R52 · 2025 · '+at(0)+'–'+at(series.duration)+' · '+labels.chip+'</small>'+
    '<div class="mtKeyRow"><span>'+labels.fixed+'</span><span>'+labels.smart+'</span><b>Wh</b></div>'+
    '<div class="mtDaily" role="group" aria-label="'+open+'">'+rows+'</div>'+
    '<div class="mtDayData" aria-live="polite" aria-atomic="true"><div><b id="mtDateStamp"></b><b id="mtDateDelta"></b></div>'+
    '<div class="mtDayContext"><span id="mtDateTotal"></span><span id="mtOutsideMean"></span></div><dl>'+[['lights',labels.lights],['heat',labels.heat],['cool',labels.cool]].map(([k,title])=>
      '<div><dt>'+title+'</dt><dd id="mtChange-'+k+'"></dd></div>').join('')+'</dl></div>'+
    '<small>'+T('Select a date to inspect the change. The simulation keeps meeting settings fixed and uses three days of recorded weather in Tallinn.',
      '날짜를 선택하면 항목별 증감을 볼 수 있습니다. 회의 조건은 같고 탈린의 기상 기록만 바꾼 모의 결과입니다.',
      '日付を選ぶと項目別の増減を確認できます。会議の条件は変えず、タリンの気象記録だけを変えたシミュレーションです。')+'</small>'+
    button('DayCSV',T('CSV for this date','선택한 날짜 CSV','選択日のCSV'),'down')
   detail.append(chart)
   for(const row of chart.querySelectorAll('[data-day]'))row.onclick=()=>selectDay(+row.dataset.day)
   $m('DayCSV').onclick=()=>exportCSV(trials[active])
   selectDay(active)
  }
  toggle.hidden=false
  toggle.textContent=open
  toggle.onclick=()=>{
   const compare=!chart||chart.hidden
   if(!chart)build()
   for(const item of summary)item.hidden=compare
   chart.hidden=!compare
   toggle.textContent=compare?back:open
   put('SheetTitle',compare?open:labels.report)
   sheet.scrollTop=0
  }
 }
 $m('Report').onclick=()=>{
  const a=series.fixed.wh,b=series.smart.wh
  const cells=[['lights',labels.lights],['heat',labels.heat],['cool',labels.cool],['total',labels.sum]].map(([k,l])=>'<tr><th scope="row">'+l+'</th><td>'+digits(a[k])+'</td><td>'+digits(b[k])+'</td><td>'+signed(b[k]-a[k])+'</td></tr>').join('')
  const missing=series.smart.missing
  showPanel(labels.report,'<div class="mtReport"><small>'+labels.chip+' · '+series.date+' · '+at(0)+'–'+at(series.duration)+'</small>'+
    '<strong>'+signed(-series.savings)+' Wh <small>('+signed(-series.savings*100/a.total)+'%)</small></strong>'+
    '<table><thead><tr><th>Wh</th><th>'+labels.fixed+'</th><th>'+labels.smart+'</th><th>Δ</th></tr></thead><tbody>'+cells+'</tbody></table>'+
    '<p>'+labels.shift+' · '+(series.maxShift===null?'—':digits(series.maxShift,2)+' °C')+
    (missing?'<br>'+T('Minutes excluded for missing counts','재실 신호 누락으로 제외한 시간','人数不明で除外した時間')+' · '+missing+labels.mins:'')+'</p><p>'+assumptions()+'</p></div>'+
    '<div class="mtLinks">'+button('Gap',at(series.maxGap)+' · '+T('Largest drop','전력 차이 최대','最大削減時刻'),'live')+button('CSV','CSV','down')+'</div>')
  $m('CSV').onclick=()=>exportCSV(series)
  enableDayComparison()
  $m('Gap').onclick=()=>{adoptReport=true;$m('Sheet').close();seek(series.maxGap)}
 }
 function recalc(patch){
  series=meetingTrial.run({...settings,...patch})
  settings=series.settings
  chartDirty=true;update()
 }
 // The tour steps through the same minute frames as manual inspection.
 // Its clock is independent of frame rate and never changes the visitor's trial.
 function chapters(){
  const intro=T('Prepare','준비','準備'),arrival=T('Arrival','입실','入室')
  const leaving=T('Exit','퇴실','退室'),saving=T('Standby','절전','節電')
  const row=(length,from,to,view,auto,tag,heading,detail)=>({length,from,to,view,auto,text:[tag,heading,detail]})
  return [
   row(5,9,14,0,true,intro,
    T('The room gets ready.','빈 회의실이 회의를 준비합니다','会議の準備が始まります'),
    T('Five minutes before the booking, the lights come on at 30%. Follow one room from entry through recovery.','회의 5분 전, 조명이 30%로 켜집니다. 한 공간에서 입실부터 퇴실 후 온도 복귀까지 살펴보세요.','開始5分前に30%で点灯。入室から退室後の温度復帰までを追います。')),
   row(9,14,23,0,true,arrival,
    T('Eight people take their seats.','참석자 8명이 입실합니다','8人が入室します'),
    T('Presence starts the meeting. As people enter, ventilation and heat gains change together.','입실을 확인하면 회의가 시작됩니다. 인원이 늘면서 환기량과 실내 발열도 달라집니다.','入室を確認して会議が始まります。人数に応じて換気量と室内の発熱が変わります。')),
   row(4,43,43,1,false,labels.fixed,
    T('Seven lights at full output.','시간 제어는 조명 7개를 모두 켭니다','時間制御なら7台とも全点灯'),
    T('At 15:28 the schedule alone uses 210 W for lighting, even at the windows.','15시 28분, 시간 제어는 창가까지 최대 밝기로 켭니다. 조명에만 210 W를 씁니다.','15時28分。時間制御では窓側も全点灯。照明だけで210 Wです。')),
   row(6,43,43,1,true,labels.smart,
    T('Same minute, less light at the window.','같은 시각, 창가부터 밝기를 낮춥니다','同じ時刻に窓側を減光'),
    T('The selected light receives more daylight. Check its output and compare the two power curves below.','선택한 창가 조명의 밝기와 전체 조명 전력을 확인하세요. 아래 두 선은 냉난방을 합친 소비전력입니다.','窓側の点灯率と全体の照明電力を見てください。下の2本の線は空調を含む電力です。')),
   row(5,44,56,2,true,labels.air,
    T('The room needs more fresh air.','CO₂가 오르면 환기를 늘립니다','CO₂の上昇で換気を強化'),
    T('At 700 ppm, the simulated air exchange rises to six times per hour. Both policies use the same airflow.','이 모형은 700 ppm에서 시간당 환기 횟수를 6회로 올립니다. 두 제어 방식의 환기 조건은 같습니다.','このモデルは700 ppmで換気を毎時6回に増やします。両方式で換気条件は同じです。')),
   row(8,57,65,0,true,leaving,
    T('The meeting ends early.','예정보다 일찍 회의가 끝났습니다','予定より早く会議が終了'),
    T('The last person leaves at 15:50. The controller waits five minutes in case anyone returns.','마지막 사람이 15시 50분에 퇴실합니다. 다시 들어올 수 있어 5분간 빈방인지 확인합니다.','最後の1人が15時50分に退室。戻る可能性を考えて5分間空室を確認します。')),
   row(4,65,73,1,true,saving,
    T('Vacancy releases the room.','빈방을 확인한 뒤 조명을 끕니다','空室確認後に消灯'),
    T('The lights switch off at 15:55. The temperature band widens until recovery begins.','15시 55분에 예약을 해제하고 조명을 끕니다. 원래 설정으로 돌아갈 때까지 실내 온도의 허용 범위를 넓힙니다.','15時55分に予約を解放して消灯。温度の許容範囲も復帰前まで広げます。')),
   row(4,90,110,0,true,labels.report,
    T('Include the recovery load.','온도 복귀에 든 전력까지 계산합니다','温度復帰の電力も合計'),
    T('The report separates lighting, heating and cooling over 110 minutes using the same recorded weather.','같은 기상 기록으로 110분 동안의 조명·난방·냉방 전력량을 나눠 비교합니다.','同じ気象記録で110分間の照明、暖房、冷房の電力量を比較します。'))
  ]
 }
 const tourLabel=$m('Guide').title
 function labelTour(running){
  const b=$m('Guide'),title=running?T('End tour','시연 종료','体験終了'):tourLabel
  b.title=title;b.setAttribute('aria-label',title)
  b.setAttribute('aria-pressed',String(running))
  b.innerHTML=icon(running?icons.close:icons.play,16)+'<span>'+title+'</span>'
  $m('Progress').hidden=!running
 }
 function endTour(restore=true){
  if(!tour)return
  const saved=tour.saved
  delete d.dataset.chapter; tour=null;fraction=0
  labelTour(false)
  if(restore){
   ;({minute,simulation,role,fixture,layer,series,settings,compare}=saved)
  }
  chartDirty=true
  update()
 }
 function advanceTour(now){
  // Do not run past a whole chapter after a browser stall. Normal frame
  // jitter keeps the same 45 s timeline. Longer stalls pause excess time.
  if(tour.last!==undefined){
   const stall=now-tour.last
   if(stall>1000)tour.start+=stall-1000
  }
  tour.last=now
  const elapsed=Math.max(0,(now-tour.start)/1000)
  let at=elapsed,n=0
  const list=tour.chapters
  while(n<list.length&&at>=list[n].length)at-=list[n++].length
  if(n>=list.length){
   const saved=tour.saved
   minute=series.duration
   endTour(false)
   adoptReport=false
   $m('Report').click()
   // A completed demonstration is a temporary scenario. Keep its report
   // exportable until dismissal, then reinstate the visitor's settings.
   $m('Sheet').addEventListener('close',()=>{
    if(!d.open||adoptReport)return
    ;({minute,simulation,role,fixture,layer,series,settings,compare}=saved)
    chartDirty=true;update()
   },{once:true})
   return
  }
  const item=list[n],changed=n!==tour.part
  const time=item.from+(item.to-item.from)*at/item.length
  fraction=time%1
  $m('Progress').firstChild.style.transform='scaleX('+(elapsed/45)+')'
  if(changed||minute!==Math.floor(time)){
   minute=Math.floor(time)
   if(changed){
    d.dataset.chapter=n; tour.part=n;layer=item.view;simulation=item.auto
    chartDirty=true
   }
   update()
  }
 }
 $m('Guide').onclick=()=>{
  if(tour)return endTour()
  pause()
  tour={start:performance.now(),part:-1,chapters:chapters(),saved:{minute,simulation,role,fixture,layer,series,settings,compare}}
  compare=false;role=0;fixture=0;series=meetingTrial.run();settings=series.settings
  labelTour(true)
  advanceTour(tour.start);requestFrame()
 }
 // An explicit timeline, scenario or role choice takes over immediately.
 for(const name of ['click','input','change'])d.addEventListener(name,e=>{
  entryEpoch++
  if(!tour||e.target.closest('#mtGuide,.mtNav,#mtPlan,#mtScene,#mtPlanView'))return
  endTour()
 },true)
 function playing(on){
  if(play===on)return
  play=on
  const title=play?labels.pause:labels.play,b=$m('Play')
  b.setAttribute('aria-label',title);b.title=title
  b.innerHTML=icon(play?icons.pause:icons.play)+'<span>'+title+'</span>'
 }
 function pause(){playing(false);fraction=0}
 function seek(t){pause();minute=t;update()}
 function begin(){
  if(minute===series.duration)seek(0)
  playingFrom=minute;startTime=performance.now()
  playing(true);requestFrame()
 }
 function tabsFor(k,fn){
  $m(k).onclick=e=>{
   const button=e.target.closest('button[data-n]')
   if(button)fn(+button.dataset.n)
  }
 }
 const toggleWindow=$m('Window')
 toggleWindow.setAttribute('aria-controls','mtSunPanel')
 toggleWindow.setAttribute('aria-expanded','false')
 for(const [name,label] of [['Facing','Direction'],['Blind','Transmission']]){
  $m(name).setAttribute('role','group')
  $m(name).setAttribute('aria-labelledby','mt'+label)
 }
 function showStudy(enabled){
  $m('Standard').hidden=enabled
  $m('SunPanel').hidden=!enabled
  $m('Compare').hidden=enabled
  toggleWindow.setAttribute('aria-expanded',String(enabled))
  const title=enabled?T('Back to meeting','회의로 복귀','会議に戻る'):daylight.title
  toggleWindow.querySelector('span').textContent=title
  toggleWindow.setAttribute('aria-label',title);toggleWindow.title=title
  toggleWindow.querySelector('path').setAttribute('d',icons[enabled?'back':'sun'])
  d.toggleAttribute('data-window',enabled)
  if(!enabled)d.removeAttribute('data-original')
 }
 function changeStudy(patch){
  const opts={...settings,...patch}
  study.preview=false
  if(!study.original||study.original.settings.weather!==opts.weather)
   study.original=meetingTrial.run({...opts,bearing:'ifc',shade:100})
  recalc(opts)
  const {bearing,shade,weather}=settings
  const idx=meetingTrial.bearings.indexOf(bearing)
  selectOn('Facing',idx);selectOn('Blind',meetingTrial.shades.indexOf(shade))
  put('Direction',daylight.direction+' · '+(idx?bearing:meetingTrial.reference)+'°')
  $m('Record').value=weather
  const energy=w=>[w.lights,w.heat+w.cool,w.total]
  const a=energy(study.original.smart.wh),b=energy(series.smart.wh)
  for(let i=0;i<3;i++){
   put('Base'+i,digits(a[i]));put('Test'+i,digits(b[i]));put('Diff'+i,signed(b[i]-a[i]))
   $m('Diff'+i).classList.toggle('more',b[i]-a[i]>=.05)
  }
  const delta=i=>b[i]-a[i]
  put('Finding',Math.abs(delta(2))<.05?
   T('Try 45% transmission or a different day.','투과율을 45%로 바꾸거나 다른 날을 선택해 보세요.','透過率45%や別の日を試してください。'):
   delta(0)>.05&&delta(1)<-.05?
   (delta(2)<0?
    T('The drop in HVAC energy outweighs the extra lighting.','조명은 더 썼지만 냉난방에서 그보다 많이 절약했습니다.','照明の増加分を上回る空調の節電効果があります。'):
    T('Extra lighting outweighs the drop in HVAC energy.','냉난방 절감량보다 조명에 더 쓴 전력량이 큽니다.','照明の増加分が空調の削減分を上回ります。')):
   T('Change the weather to see how the balance shifts.','기상 기록을 바꿔 조명과 냉난방의 비중을 비교해 보세요.','天候を変えて照明と空調の割合を比べましょう。'))
  labelOriginal()
  const twin=$m('Twin')
  twin.textContent=T('Light twin →','조명 트윈 →','照明ツイン →')
  for(const [k,v] of Object.entries({bearing,shade,weather}))url.searchParams.set(k,v)
  setHash('meeting')
 }
 function labelOriginal(){
  d.toggleAttribute('data-original',study.preview)
  const b=$m('Original'),title=study.preview?T('View trial','변경안 보기','変更案を表示'):T('View original','원안 보기','基準を表示')
  b.querySelector('span').textContent=title;b.title=title;b.setAttribute('aria-label',title)
 }
 function enterStudy(patch,lamp){
  pause()
  study={saved:{series,settings,simulation,layer,compare,minute,fixture}}
  if(lamp)fixture=lamp-1
  compare=false;simulation=true;layer=1
  showStudy(true)
  changeStudy(patch)
 }
 function leaveStudy(){
  if(!study)return
  pause()
  ;({series,settings,simulation,layer,compare,minute,fixture}=study.saved)
  study=null
  for(const k of ['bearing','shade','weather','lamp'])url.searchParams.delete(k)
  setHash(location.hash)
  showStudy(false)
  chartDirty=true;update()
 }
 toggleWindow.onclick=()=>study?leaveStudy():enterStudy({shade:45})
 $m('Original').onclick=()=>{study.preview=!study.preview;labelOriginal();update()}
 $m('Record').onchange=e=>changeStudy({weather:+e.target.value})
 tabsFor('Facing',i=>changeStudy({bearing:meetingTrial.bearings[i]}))
 tabsFor('Blind',i=>changeStudy({shade:meetingTrial.shades[i]}))
 // A daily plan and the 110-minute meeting have independent clocks.
 const dayLabels={
  title:T('24 h blinds','하루 자동 제어','1日の自動制御'),
  fixed:T('Fixed','고정','固定'),auto:T('Auto','자동','自動'),
  schedule:T('Blind schedule','블라인드 시간표','ブラインド時刻表'),
  fixedLevel:T('Fixed blind','고정 투과율','固定透過率'),
  open:T('Open all day','하루 종일 개방','終日全開'),
  time:T('Time','시각','時刻')
 }
 const clockDay=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
 const axis=d.querySelector('.mtAxis')
 const nav=d.querySelector('.mtExperiments')
 const speed=$m('Speed')
 const dayInput=$m('Day')
 const dayPane=$m('DayPanel')
 const stamp=t=>clockDay(t)+' · '+series.smart.plan[Math.floor(t/60)]+'%'
 const miniTable=()=>[labels.light,daylight.hvac,labels.sum].map((name,i)=>
  '<b>'+name+'</b><span id="mtDF'+i+'"></span><span id="mtDA'+i+'"></span><b id="mtDD'+i+'"></b>').join('')
 dayPane.innerHTML=`
  <div class="dcSettings">
   <div class="mtSunHead"><b>${dayLabels.schedule}</b>${select('DayWeather',labels.solar,[[0,'07.01'],[1,'07.05'],[2,'01.18']].map(([key,date])=>[key,date+' · '+[T('Sun','맑음','晴れ'),T('Dim','흐림','曇り'),T('Cold','겨울','冬')][key]]))}</div>
   <div class="mtSunField"><span id="mtDAngle"></span>${rows('DBearing',daylight.bearing)}</div>
   <div class="mtSunField"><span id="mtDLevel">${dayLabels.fixedLevel}</span>${rows('DShade',['100%','45%','12%'])}</div>
  </div>
  <div class="dcResult">
   <div class="mtSunHead"><b>${T('24 h · simulation','24시간 모의 결과','24時間の試算')}</b><strong id="mtDSaving"></strong></div>
   <div class="mtSunLedger" aria-live="polite" aria-atomic="true"><span>kWh</span><span>${dayLabels.fixed}</span><span>${dayLabels.auto}</span><span>${T('Change','증감','差')}</span>${miniTable()}</div>
   <p id="mtDWhy"></p>
  </div>
  <div class="dcLinks">${button('Jump',T('Next change','다음 전환','次の切替'),'go')}<button type="button" id="mtDayOptions" aria-haspopup="dialog">${T('Compare','대안 비교','比較')}</button>${button('DayReport',T('Plan','운영표','時刻表'),'live')}</div>`
 $m('DayChoice').innerHTML=rows('DView',[dayLabels.fixed,dayLabels.auto])
 for(const [group,id] of [['DBearing','DAngle'],['DShade','DLevel']]){
  $m(group).setAttribute('role','group')
  $m(group).setAttribute('aria-labelledby','mt'+id)
 }
 function dayLedger(){
  const a=series.fixed.wh,b=series.smart.wh
  const list=w=>[w.lights,w.heat+w.cool,w.total].map(v=>v/1000)
  const base=list(a),auto=list(b)
  for(let i=0;i<3;i++){
   put('DF'+i,digits(base[i],3));put('DA'+i,digits(auto[i],3))
   put('DD'+i,signed(auto[i]-base[i],3))
   $m('DD'+i).classList.toggle('more',auto[i]-base[i]>=.0005)
  }
  put('DSaving',signed(100*(b.total-a.total)/a.total)+'%')
  $m('DSaving').classList.toggle('more',b.total>a.total)
  const events=series.smart.changes
  const why=!events.length?T('The plan leaves the blind open. Extra daylight helps more than shading today.','오늘은 블라인드를 계속 엽니다. 햇빛을 들이는 쪽이 전력을 덜 씁니다.','今日は終日全開です。日射を取り入れる方が電力量を抑えられます。'):
   T('Select a point on the strip to inspect the room at that hour.','아래 시간표에서 블라인드가 바뀌는 시각을 눌러 실내를 확인하세요.','下の時刻表で切替時の室内を確認できます。')
  const moreLight=a.lights<b.lights
  const different=moreLight&&a.total>b.total
  const held=Math.abs(series.fixed.end-daily.open.end)>.05||series.fixed.comfort>daily.open.comfort+1e-8
  put('DWhy',held&&a.total<b.total?
   T('The fixed setting uses less electricity but falls outside the temperature limits.','고정 설정이 전력을 덜 쓰지만 온도 조건을 충족하지 못합니다.','固定の方が省電力ですが温度条件を満たしません。'):
   different?T('Lights use more, but lower HVAC use cuts the total. Switch between the two views below the room.','조명은 더 쓰지만 냉난방이 더 많이 줄어듭니다. 실내 화면에서 고정과 자동을 번갈아 보세요.','照明は増えても空調がそれ以上に減ります。室内で固定と自動を切り替えてみましょう。'):why)
  $m('Jump').disabled=!events.length
  $m('Jump').querySelector('span').textContent=events.length?T('Next change','다음 전환','次の切替'):dayLabels.open
  $m('Jump').setAttribute('aria-label',$m('Jump').querySelector('span').textContent)
  $m('Jump').title=$m('Jump').getAttribute('aria-label')
 }
 function thermalLabel(row){
  if(Math.abs(row.cool)<.05&&Math.abs(row.heat)>=.05)return T('Heating','난방','暖房')
  if(Math.abs(row.heat)<.05&&Math.abs(row.cool)>=.05)return T('Cooling','냉방','冷房')
  return T('HVAC','냉난방','空調')
 }
 function hourlyChart(){
  const {rows,saving,rise,offsets}=series.hourly
  const peak=Math.max(1,...rows.flatMap(r=>[Math.abs(r.lights),Math.abs(r.hvac)]))
  const step=1100/24
  const bar=(v,x,color)=>{
   const dy=v*34/peak
   return '<rect x="'+x+'" y="'+(37-Math.max(dy,0))+'" width="17" height="'+Math.abs(dy)+'" fill="'+color+'"/>'
  }
  $m('Chart').innerHTML='<rect id="mtBin" width="'+step+'" height="74" fill="currentColor" opacity=".18"/>'+
   offsets.map(r=>'<rect x="'+(r.hour*step+2)+'" width="'+(step-4)+'" height="74" rx="4" fill="var(--lampBar)" fill-opacity=".13" stroke="var(--lampBar)" stroke-dasharray="3 2" vector-effect="non-scaling-stroke"/>').join('')+
   rows.map(r=>bar(r.lights,r.hour*step+4,'var(--lampBar)')+bar(r.hvac,r.hour*step+23,'var(--mtKey)')).join('')+
   '<line x2="1100" y1="37" y2="37" stroke="var(--ink)" opacity=".65" vector-effect="non-scaling-stroke"/>'
  for(const [key,row,title] of [['Best',saving,T('Peak saving','최대 절감','最大削減')],['Worst',rise,T('Peak rise','최대 증가','最大増加')]]){
   const b=$m(key)
   b.disabled=!row
   b.textContent=title+' '+(row?clockDay(row.hour*60):'—')
   b.onclick=row?()=>seek(row.hour*60):null
  }
 }
 $m('Units').onclick=()=>{
  daily.delta=!daily.delta
  daily.hour=null
  dayChart();update()
 }
 function dayChart(){
  const {smart,fixed}=series
  const peak=Math.max(1,smart.peak,fixed.peak)
  // Keep power curves, sun hours and transmission on a single time axis.
  const path=run=>run.frames.map((f,i)=>(i?'L':'M')+(1100*i/1439).toFixed(2)+','+(71-66*f.power.total/peak).toFixed(1)).join(' ')
  const ticks=smart.plan.map((pct,h)=>{
   const sky=smart.frames[h*60+30].sky
   const weight=sky.light*(1-sky.cover/100)
   return '<rect x="'+1100*h/24+'" y="0" width="'+1100/24+'" height="74" fill="#e9ae46" opacity="'+(weight*.30)+'"/>'
  }).join('')
  $m('Chart').innerHTML=ticks+'<path class="mtFixed" d="'+path(fixed)+'"/><path class="mtSmart" d="'+path(smart)+'"/>'
  d.toggleAttribute('data-hourly',daily.delta)
  put('Units',daily.delta?T('Power W','전력 W','電力 W'):T('Change Wh','증감 Wh','差 Wh'))
  if(daily.delta)hourlyChart()
  const moves=smart.changes
  series.stops=moves.length?[0,...moves].map(h=>h*60):[480,720,960,1200]
  $m('Steps').innerHTML=series.stops.map((t,i)=>'<button data-n="'+i+'" aria-label="'+dayLabels.auto+' '+stamp(t)+'"><b>'+clockDay(t)+'</b> '+smart.plan[t/60]+'%</button>').join('')
  $m('DayStrip').innerHTML=smart.plan.map((pct,h)=>'<button type="button" data-level="'+pct+'" aria-label="'+stamp(h*60)+'" title="'+stamp(h*60)+'"></button>').join('')
 }
 function refreshDay(patch,initial=false){
  const opts={...daily.opts,...patch}
  if(!initial&&(opts.weather!==daily.opts.weather||opts.bearing!==daily.opts.bearing))daily.origin=null
  if(!daily.solver||opts.weather!==daily.opts.weather||opts.bearing!==daily.opts.bearing)
   daily.solver=blindDay.solve(opts.weather,opts.bearing)
  daily.opts=opts
  series=daily.solver.compare(opts.shade)
  if(initial)minute=60*(series.smart.changes[0]??14)+20
  daily.open=daily.solver.compare(100).fixed
  const {weather,bearing,shade}=opts
  $m('DayWeather').value=weather
  put('DAngle',T('Facing','창 방향','窓の向き')+' · '+(bearing==='ifc'?meetingTrial.reference:bearing)+'°')
  selectOn('DBearing',meetingTrial.bearings.indexOf(bearing))
  selectOn('DShade',meetingTrial.shades.indexOf(shade))
  daily.hour=null;dayLedger();dayChart()
  for(const [k,v] of Object.entries({day:1,weather,bearing,shade}))url.searchParams.set(k,v)
  setHash('meeting')
  update()
 }
 function dayUpdate(){
  const f=frame(),hr=Math.floor(minute/60),pct=Math.round(100*f.blind)
  const state=simulation?dayLabels.auto:dayLabels.fixed
  d.toggleAttribute('data-night',f.sky.altitude<0)
  d.dataset.minute=minute
  d.dataset.current=simulation?'auto':'fixed'
  put('Clock',clockDay(minute));put('State',state+' · '+pct+'%')
  put('Date',series.date+' · '+labels.history)
  put('Weather',digits(f.sky.temp)+' °C · '+Math.round((100-f.sky.cover)*.6)+labels.mins+T(' sun',' 일조',' 日照'))
  put('Focus',layer===1?'L'+(fixture+1)+' · '+f.points[fixture].output+'% · '+power(f.power.lights):
   layer===2?f.ach+' ACH · '+fmt(f.air)+' ppm':digits(f.temperature)+' °C · '+f.count+T(' people','명','人'))
  $m('Focus').disabled=layer!==1
  if(!daily.delta){
   put('Power',labels.power+' · '+power(f.power.total))
   put('Ref',dayLabels.fixed+' '+power(series.fixed.frames[minute].power.total))
   put('Auto',dayLabels.auto+' '+power(series.smart.frames[minute].power.total))
  }
  selectOn('DView',+simulation);selectOn('Layer',layer)
  const current=series.stops.reduce((n,t,i)=>t<=minute?i:n,-1)
  selectOn('Steps',current)
  let description=''
  if(daily.delta){
   const row=series.hourly.rows[hr]
   const net=clockDay(hr*60)+'–'+(hr===23?'24:00':clockDay((hr+1)*60))+' · '+T('Net ','합계 ','計 ')+signed(row.total)+' Wh'
   const lights=T('Lights','조명','照明')+' '+signed(row.lights)
   const hvac=thermalLabel(row)+' '+signed(row.hvac)
   const offset=series.hourly.offsets.includes(row)
   $m('Power').classList.toggle('mtOffsetActive',offset)
   put('Power',net);put('Ref',lights);put('Auto',hvac)
   description=' · '+dayLabels.auto+' − '+dayLabels.fixed+' · '+net+' · '+lights+' Wh · '+hvac+' Wh'
   if(daily.hour!==hr)$m('Bin').setAttribute('x',1100*hr/24)
  }
  if(daily.hour!==hr){
   daily.hour=hr;selectOn('DayStrip',hr)
   const {offsets,largest}=series.hourly,b=$m('Offset')
   if(daily.lastOffset?.hour!==hr)daily.lastOffset=null
   const index=offsets.indexOf(daily.lastOffset)
   const target=offsets.length?offsets[(index+1)%offsets.length]:largest
   const title=offsets.length?T('Lights','조명','照明')+(target.lights<0?'↓ ':'↑ ')+thermalLabel(target)+(target.hvac<0?'↓':'↑'):
    target?T('Top change','큰 변화','変化が最大'):T('No change','변화 없음','変化なし')
   b.disabled=!target
   const jump=target?(offsets.length?(daily.lastOffset?T('Next ','다음 ','次 '):'↗ '):T('Max ','최대 ','最大 '))+clockDay(target.hour*60):'—'
   b.textContent=title+'\n'+jump
   b.title=title+' · '+jump+(target?' · '+T('Net ','합계 ','計 ')+signed(target.total)+' Wh':'')
   b.setAttribute('aria-label',b.title)
   b.onclick=target?()=>{daily.lastOffset=target;daily.hour=null;seek(target.hour*60)}:null
  }
  $m('Seek').value=minute
  $m('Seek').setAttribute('aria-valuetext',clockDay(minute)+' · '+state+' '+pct+'%'+description)
  d.style.setProperty('--mtAt',100*minute/1439+'%')
  draw();requestFrame()
 }
 function dailyInfo(){
  const {smart,fixed}=series
  const plan=[0,...smart.changes].map((h,i,a)=>'<tr><td>'+clockDay(h*60)+'–'+clockDay((a[i+1]??24)*60)+'</td><td>'+smart.plan[h]+'%</td></tr>').join('')
  const desc=T('Five simulated meetings, the same weather and ventilation. The blind can move up to three times between 06:00 and 20:00. All-day fixed settings are also tested.','가상 회의 5건과 같은 기상·환기 조건으로 비교합니다. 오전 6시부터 오후 8시 사이에 최대 세 번 조정하며 종일 고정하는 경우도 계산합니다.','同じ天候と換気で仮想会議5件を比較。6時から20時に最大3回調整します。終日固定も計算します。')
  const limit=T('The plan minimizes simulated lighting and HVAC electricity among eligible schedules. Compared with open blinds, occupied peak temperature deviation from 22 °C may not increase and the final temperature must be within 0.05 °C.','조건을 통과한 후보 중 조명과 냉난방의 합이 가장 작습니다. 완전 개방 때보다 재실 중 22°C 기준 최대 편차가 커지지 않고 자정 실온 차이가 0.05°C 이내여야 합니다.','条件を満たす中で照明と空調の合計電力量が最小の案です。全開時より在室中の22°Cからの最大偏差が増えず、終了時の室温差が0.05°C以内の案に限定します。')
  const endDiff=series.fixed.end-daily.open.end
  const fixedNote=Math.abs(endDiff)>.05||fixed.comfort>daily.open.comfort+1e-8?
   T('The selected fixed setting is outside the temperature limits.','선택한 고정 설정은 온도 조건을 벗어납니다.','選択した固定設定は温度条件を外れます。'):''
  const note=T('Full-day replay with recorded weather. The amber bands indicate modeled sunshine. Glare, actuator power and equipment wear are outside the model.','하루 전체의 기상 관측을 이용한 사후 모의 분석입니다. 그래프의 금색은 일조가 강한 시간입니다. 눈부심과 구동 전력, 마모는 계산에서 제외합니다.','観測後の気象記録による試算です。金色は日照の強さ。まぶしさ、駆動電力、摩耗は含みません。')
  showPanel(dayLabels.schedule,'<b>R52 · '+series.date+' · Tallinn-Harku</b><table><thead><tr><th>'+dayLabels.time+'</th><th>'+daylight.blind+'</th></tr></thead><tbody>'+plan+'</tbody></table><p>'+desc+'</p><b>'+T('Eligible','조건 통과','条件適合')+' '+series.eligible+' / '+series.checked+'</b><p>'+limit+'</p><p>'+labels.shift+' · '+digits(smart.comfort,2)+' °C</p><p>'+T('End temperature vs. open','개방 대비 종료 시 실온 차이','全開時との終了室温差')+' · '+signed(smart.end-daily.open.end,3)+' °C</p><p>'+fixedNote+'</p><p>'+note+'</p>'+button('DailyCSV','CSV · 24 h','down'))
  $m('DailyCSV').onclick=()=>{
   const lines=['date,time,bearing_deg,fixed_pct,auto_pct,people,outdoor_c,sun_min_per_hour,fixed_room_c,auto_room_c,fixed_light_w,fixed_heat_w,fixed_cool_w,auto_light_w,auto_heat_w,auto_cool_w']
   for(const f of smart.frames){
    const g=fixed.frames[f.t]
    const values=v=>[v.power.lights,v.power.heat,v.power.cool]
    lines.push([series.date,clockDay(f.t),meetingTrial.reference-f.rotation,g.blind*100,f.blind*100,f.count,f.sky.temp,(100-f.sky.cover)*.6,g.temperature,f.temperature,...values(g),...values(f)].map(v=>typeof v==='number'?Math.round(v*1e5)/1e5:v).join(','))
   }
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([lines.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}))
   a.download='R52-blinds-'+series.date+'-'+series.settings.bearing+'-'+series.settings.shade+'.csv'
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
  }
 }
 function enterDay(opts){
  pause()
  daily={delta:true,saved:{series,settings,minute,compare,layer,simulation,fixture,study,query:url.search,axis:axis.innerHTML,speed:speed.innerHTML,rate:speed.value}}
  study=null;compare=false;simulation=true;layer=1
  d.setAttribute('data-daily','')
  d.removeAttribute('data-window')
  $m('Wipe').hidden=$m('Standard').hidden=$m('SunPanel').hidden=nav.hidden=true
  $m('DayChoice').hidden=dayPane.hidden=$m('DayStrip').hidden=false
  put('Title',T('R52 · Blind control','R52 · 블라인드 제어','R52・日射制御'))
  dayInput.textContent=T('← Meeting','← 회의 비교','← 会議比較')
  dayInput.setAttribute('aria-expanded','true')
  $m('Seek').max=1439
  axis.innerHTML=['00:00','06:00','12:00','18:00','24:00'].map(t=>'<span>'+t+'</span>').join('')
  speed.innerHTML=[1,2,4].map(i=>'<option value="'+i+'"'+(i===2?' selected':'')+'>'+15*i+T(' min/s','분/초','分/秒')+'</option>').join('')
  refreshDay(opts,true)
 }
 function leaveDay(){
  if(!daily)return
  pause()
  const saved=daily.saved
  ;({series,settings,minute,compare,layer,simulation,fixture,study}=saved)
  daily=null;travel=null
  d.removeAttribute('data-daily');d.removeAttribute('data-hourly');d.removeAttribute('data-night');delete d.dataset.current
  $m('DayChoice').hidden=dayPane.hidden=$m('DayStrip').hidden=true
  nav.hidden=false
  showStudy(!!study)
  put('Title',labels.title)
  dayInput.textContent=dayLabels.title
  dayInput.setAttribute('aria-expanded','false')
  $m('Seek').max=110
  axis.innerHTML=saved.axis
  speed.innerHTML=saved.speed;speed.value=saved.rate
  url.search=saved.query
  setHash(location.hash)
  chartDirty=true;update()
 }
 dayInput.textContent=dayLabels.title
 dayInput.onclick=()=>daily?leaveDay():enterDay({weather:settings.weather,bearing:settings.bearing,shade:settings.shade})
 $m('DayWeather').onchange=e=>refreshDay({weather:+e.target.value})
 $m('DayReport').onclick=dailyInfo
 $m('DayOptions').onclick=()=>{
  const hour=Math.floor(minute/60),rows=blindDay.alternatives(daily.solver,hour)
  const current=rows.find(r=>r.shade===(simulation?null:daily.opts.shade))
  const scale=Math.max(1,...rows.map(r=>r.total))
  const name=r=>r.shade===null?dayLabels.auto:r.shade+'%'
  const title=T('Blind simulation','블라인드 설정 비교','ブラインド試算')
  const light=T('Lights','조명','照明'),hvac=T('HVAC','냉난방','空調')
  const heading=T('Total','합계','合計')
  const target=T('Met','충족','達成')
  const hint=T('Select a row to inspect the same minute.','설정을 누르면 같은 시각의 실내를 볼 수 있습니다.','行を選ぶと同じ時刻の室内を表示します。')
  const body=rows.map((r,i)=>{
   const score=r.coverage
   const width=n=>100*n/scale+'%'
   const flags=r.outside?' †':''
   return `<button type="button" data-option="${i}" aria-pressed="${r===current}">
    <b>${name(r)}${flags}</b><span>${digits(r.lights/1000,3)}</span><span>${digits(r.hvac/1000,3)}</span><b>${digits(r.total/1000,3)}</b><span>${score?digits(100*score.met/score.samples,0)+'%':'—'}</span>
    <i aria-hidden="true"><i style="width:${width(r.lights)}"></i><i style="width:${width(r.hvac)}"></i></i>
    <small>${score?T('Daylight ','자연광 ','昼光 ')+digits(score.credit,1):'—'}</small><small>${signed(r.total-current.total)} Wh</small><small>${signed(r.hourWh-current.hourWh)} Wh</small>
   </button>`
  }).join('')
  const change=series.hourly.rows[hour]
  const breakdown=dayLabels.auto+' − '+daily.opts.shade+'% · '+light+' '+signed(change.lights)+' · '+thermalLabel(change)+' '+signed(change.hvac)+' = '+signed(change.total)+' Wh'
  const decline=rows.some(r=>!r.coverage||r.outside)
  showPanel(title,`<div id="mtCompareDay">
   <b>${series.date} · ${$m('DAngle').textContent} · ${clockDay(minute)}</b>
   <div>${breakdown}</div><div>${hint}</div>
   <div class="optionHead"><span>kWh</span><span>${light}</span><span>${hvac}</span><span>${heading}</span><span>${target}</span></div>
   <div class="optionDelta"><span>Δ · ${name(current)}</span><span>24 h</span><span>${clockDay(hour*60)}–${clockDay((hour+1)*60)}</span></div>
   ${body}
   <button id="mtRestore" type="button" ${daily.origin?'':'hidden'}>${T('Restore original','원래 설정으로 돌아가기','元の設定に戻す')}</button>
   <div>${T('Met = occupied samples reaching 85 points from daylight and lamps. Daylight shows average points. No lux measurements. Missing: —.','사람이 있는 동안 햇빛과 조명을 합쳐 밝기가 85점 이상인 비율이 충족률입니다. 자연광은 모의 계산한 평균 점수입니다. 자료가 없으면 —로 표시합니다.','在室中に昼光と照明出力の合計が85点以上となる割合です。昼光は平均寄与点です。実測照度ではありません。欠測は —。')}</div>
   ${decline?T('† Outside temperature limits or missing evidence. No recommendation.','† 온도 조건을 벗어나거나 자료가 부족해 추천하기 어렵습니다.','† 温度条件外またはデータ不足のため推奨を保留します。'):''}
  </div>`)
  const apply=(auto,shade)=>{
   $m('Sheet').close()
   simulation=auto
   refreshDay({shade})
  }
  for(const b of $m('CompareDay').querySelectorAll('[data-option]'))b.onclick=()=>{
   const row=rows[+b.dataset.option]
   if(row!==current)daily.origin??={auto:simulation,shade:daily.opts.shade}
   apply(row.shade===null,row.shade??daily.opts.shade)
  }
  $m('Restore').onclick=()=>{
   const original=daily.origin
   daily.origin=null
   apply(original.auto,original.shade)
  }
 }
 $m('Jump').onclick=()=>{
  const jumps=series.smart.changes.map(h=>h*60)
  simulation=true;seek(jumps.find(t=>t>minute)??jumps[0])
 }
 $m('DayStrip').onclick=e=>{
  const h=[...$m('DayStrip').children].indexOf(e.target)
  if(h>=0){simulation=true;seek(h*60)}
 }
 tabsFor('DBearing',i=>refreshDay({bearing:meetingTrial.bearings[i]}))
 tabsFor('DShade',i=>refreshDay({shade:meetingTrial.shades[i]}))
 tabsFor('DView',i=>{simulation=!!i;update()})

 tabsFor('Roles',n=>{leaveDay();leaveStudy();role=n;if(n!==0)simulation=true;chartDirty=true;update()})
 tabsFor('Policy',n=>{simulation=!!n;chartDirty=true;update()})
 tabsFor('Mode',n=>{layer=1;recalc({mode:modes[n][0]})})
 tabsFor('Steps',n=>{if(daily)simulation=true;seek(series.stops[n])})
 tabsFor('Layer',selectLayer)
 ;[0,1,2,2].forEach((k,i)=>{$m('Measure'+i).onclick=()=>selectLayer(k)})
 $m('Play').onclick=()=>play?pause():begin()
 $m('Seek').oninput=e=>seek(+e.target.value)
 $m('Speed').onchange=()=>{if(play)begin()}
 $m('Restart').onclick=()=>seek(0)
 $m('Near').onclick=()=>controller.zoom(.85)
 $m('Far').onclick=()=>controller.zoom(1/.85)
 $m('Reset').onclick=()=>controller.reset()
 $m('Plan').onclick=()=>{flatMode=!flatMode;display();update()}
 const blade=$m('Cut')
 function positionBlade(){
  cut=(+blade.value)/100
  world.style.setProperty('--mtCut',blade.value+'%')
  blade.setAttribute('aria-valuetext',labels.fixed+' '+blade.value+'% · '+labels.smart+' '+(100-blade.value)+'%')
  draw()
 }
 blade.oninput=positionBlade
 $m('Compare').onclick=()=>{
  compare=!compare
  if(compare){layer=1;blade.value='50';positionBlade()}
  update()
 }
 $m('Focus').onclick=()=>{fixture=(fixture+1)%7;update()}
 $m('Story').onchange=e=>{
  const story=e.target.value
  pause();minute=story==='lost'?56:story==='absent'?25:43
  simulation=true;recalc({story})
 }
 $m('Extend').onclick=()=>recalc({extend:!settings.extend})
 $m('Lang').onchange=e=>{
  const link=new URL(location.href)
  link.searchParams.set('lang',e.target.value)
  location.href=link.href
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();endTour()}else if(d.open){draw();requestFrame()}})
 reduced.addEventListener('change',()=>{draw();requestFrame()})
 function show(){
  if(d.open)return
  stop();$('week').dispatchEvent(new Event('pauseArchive'))
  if(!series){
   role=0;minute=43;layer=1;fixture=0;simulation=true;flatMode=false
   $m('Speed').value='2'
  }
  d.showModal()
  if(!series)recalc({})
  else update()
  const guided=url.searchParams.get('tour')==='1'
  if(!guided&&!study){
   const param=(k,values)=>values.find(x=>String(x)===url.searchParams.get(k))
   const bearing=param('bearing',meetingTrial.bearings),shade=param('shade',meetingTrial.shades)
   if(url.searchParams.get('day')==='1'){
    const opts={weather:param('weather',[0,1,2])??0,bearing:bearing??'ifc',shade:shade??100}
    for(const k of ['day','bearing','shade','weather'])url.searchParams.delete(k)
    const entry=blindDay.entry(url.searchParams)
    for(const k of ['hour','lamp','compare'])url.searchParams.delete(k)
    enterDay(opts)
    if(entry.lamp!==null)fixture=entry.lamp-1
    if(entry.compare)simulation=false
    if(entry.hour!==null)seek(entry.hour*60)
    else if(entry.lamp!==null||entry.compare)update()
    if(entry.compare)$m('DayOptions').click()
   }else if(bearing!==undefined||shade!==undefined)enterStudy({
    bearing:bearing??'ifc',shade:shade??100,weather:param('weather',[0,1,2])??settings.weather
   },param('lamp',[1,2,3,4,5,6,7]))
  }
  if(guided){
   url.searchParams.delete('tour');setHash('meeting')
  }
  const epoch=++entryEpoch
  mount().then(()=>{
   if(epoch===entryEpoch&&guided&&d.open&&!document.hidden&&!$m('Sheet').open&&!tour&&!play)$m('Guide').click()
  })
 }
 function setHash(hash){
  url.hash=hash
  history.replaceState(history.state,'',url)
 }
 entry.onclick=()=>{setHash('meeting');show()}
 $m('Close').onclick=$m('Back').onclick=()=>d.close()
 d.onclose=()=>{
  entryEpoch++;pause();endTour();leaveDay();leaveStudy()
  if(activity)cancelAnimationFrame(activity)
  activity=null
  if(location.hash==='#meeting')setHash('')
 }
 window.addEventListener('hashchange',()=>{
  if(location.hash==='#meeting')show()
  else if(d.open)d.close()
 })
 if(location.hash==='#meeting')show()
})()
