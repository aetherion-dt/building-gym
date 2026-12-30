'use strict'
;(()=>{
 const entry=document.createElement('button')
 entry.id='standbyOpen'
 entry.setAttribute('aria-haspopup','dialog')
 entry.textContent=tr('Vacancy trial','빈방 절전 실험','空室の節電比較')+' ↗'
 document.querySelector('.heading .title').append(entry)
 const dialog=document.createElement('dialog')
 dialog.id='standbyLab'
 dialog.setAttribute('aria-labelledby','caseTitle')
 dialog.translate=false
 const labels={
  before:tr('Current','현재','現状'),after:tr('Trial','조치 후','対策後'),
  lights:tr('Lights','조명','照明'),heat:tr('Heating','난방','暖房'),
  cool:tr('Cooling','냉방','冷房'),total:tr('Total','합계','合計'),
  owner:tr('Owner report','건물주 보고서','オーナー向け報告'),
  field:tr('Vacant room controls','빈방 절전 실험','空室の節電比較'),
  floor:tr('Floor','층 보기','フロア'),inside:tr('Room','실내','室内'),
  empty:tr('Vacant','빈방','空室'),gap:tr('Count unknown','인원 미상','人数不明'),
  standby:tr('Standby','절전 중','節電中'),resume:tr('Occupied','재실','在室'),
  back:tr('Back to trial','실험으로','比較に戻る'),
  power:tr('Lighting + HVAC','조명 + 냉난방','照明と空調'),
  savings:tr('Energy saved','절감량','削減量'),
  added:tr('Extra energy','증가량','増加量'),
  minute:tr(' min','분','分'),title:tr('3D simulation','3D 모의 운영','3Dシミュレーション')
 }
 const el=id=>dialog.querySelector('#case'+id)
 const keys=['lights','heat','cool','total']
 const options=[
  tr('Lights + HVAC','소등 + 냉난방 완화','消灯と空調緩和'),
  tr('Lights only','소등만','消灯のみ'),
  tr('HVAC only','냉난방 완화만','空調緩和のみ')
 ]
 const unit=(x,n=1)=>x.toLocaleString(lang,{minimumFractionDigits:n,maximumFractionDigits:n})
 const diff=x=>(Math.abs(x)<.05?'':x>0?'−':'+')+unit(Math.abs(x))
 const words=(id,txt)=>{const e=el(id);if(e.textContent!==txt)e.textContent=txt}
 const set=(id,on)=>el(id).setAttribute('aria-pressed',String(on))
 const opt=(v,name)=>'<option value="'+v+'">'+name+'</option>'
 const icon=(id,text,name)=>'<button id="case'+id+'" title="'+name+'" aria-label="'+name+'">'+text+'</button>'
 const cell=(id,name)=>'<div><small>'+name+'</small><b id="case'+id+'"></b></div>'
 const T=tr
 dialog.innerHTML=`
 <div class="caseHead">
  <div><span>${labels.title}</span><h2 id="caseTitle" tabindex="-1" autofocus></h2></div>
  <div class="caseTools"><button id="caseReport"></button>${icon('Close','×',T('Close','닫기','閉じる'))}</div>
 </div>
 <div class="caseBody">
  <section class="caseScene">
   <div class="casePicker">
    <select id="caseRoom" aria-label="${T('Rooms by estimated savings','예상 절감량 순으로 방 선택','推定削減量順で部屋を選択')}"></select>
    <button id="caseBest">${T('Highest saving','절감 1위','削減量1位')}</button>
    <button id="caseView"></button>
   </div>
   <div class="caseView">
    <canvas id="caseMap" tabindex="0" role="img" aria-label="${T('Select a room or drag to turn','방을 누르거나 드래그해 회전하세요','部屋を選択、ドラッグで回転')}"></canvas>
    <div id="caseCondition"></div>
    <div class="caseCamera">${icon('Plus','+',T('Zoom in','확대','拡大'))}${icon('Minus','−',T('Zoom out','축소','縮小'))}${icon('Reset','⌂',T('Reset camera','시점 복원','視点を戻す'))}</div>
   </div>
   <div class="caseReadout">${cell('Watts',labels.lights)}${cell('HVAC',T('HVAC input','냉난방 전력','空調電力'))}${cell('Temp',T('Room','실온','室温'))}${cell('Air','CO₂')}</div>
   <div class="casePlot">
    <div class="caseClock">${icon('Play','▶',T('Play','재생','再生'))}<b id="caseNow"></b>
     <div class="caseKey"><button id="caseBase">${labels.before} <b></b></button><button id="caseApplied">${labels.after} <b></b></button></div>
    </div>
    <div class="caseTrack"><svg viewBox="0 0 660 100" preserveAspectRatio="none" aria-hidden="true"></svg><input id="caseMinute" type="range" min="0" max="659" step="1" aria-label="${T('Simulation time','모의 시각','模擬時刻')}"></div>
    <div class="caseTicks"><span>08:00</span><span>11:00</span><span>14:00</span><span>17:00</span><span>19:00</span></div>
   </div>
  </section>
  <section class="caseSide">
   <div class="caseEdit"><h3>${T('When the room stays empty','빈방으로 확인되면','空室が続いたら')}</h3>
    <div class="casePick">
     <select id="caseDelay" aria-label="${T('Vacancy delay','빈방 확인 시간','空室の確認時間')}">${[3,5,10,15,30].map(n=>opt(n,n+labels.minute+T(' delay',' 후','後'))).join('')}</select>
     <select id="casePolicy" aria-label="${T('Control','제어 방식','制御方法')}">${options.map((s,i)=>opt(i,s)).join('')}</select>
    </div>
    <p id="caseLogic"></p>
    <div class="caseSteps">
     <button id="caseIdle">${T('Empty · lit','빈방 점등','空室点灯')}</button>
     <button id="casePeak">${T('Peak gap','최대 차이','最大差')}</button>
     <button id="caseReturn">${T('Re-entry','재입실','再入室')}</button>
    </div>
   </div>
   <div id="caseSummary" hidden></div>
   <div class="caseBalance">
    <div class="caseBand"><div><small id="caseCaption"></small><b id="caseAmount"></b></div><strong id="casePercent"></strong></div>
    <div id="caseBars"></div>
    <div class="caseLedger"><span>Wh</span><span>${labels.before}</span><span>${labels.after}</span><span>${T('Change','증감','増減')}</span>
    ${keys.map(k=>'<b>'+labels[k]+'</b><span id="caseA'+k+'"></span><span id="caseB'+k+'"></span><b id="caseD'+k+'"></b>').join('')}</div>
    <p id="caseCaution"></p>
   </div>
   <div id="caseLimit"></div><button id="casePrimary"></button>
  </section>
 </div>`
 document.body.append(dialog)
 const board=el('Map'),scrub=el('Minute')
 const view=floorMap(board,id=>{inside=false;if(!reporting)pick(id,true);else render()})
 let comparison,row,minute,trial,reporting,inside,playing,settings,inputs
 const elapsed=()=>row.series[minute]
 const clockText=()=>clock(minute)
 const stamp=()=>floors[row.room.f]+' / R'+row.room.id
 const data=()=>trial?comparison.after:comparison.before
 function togglePlay(on){
  clearInterval(playing)
  playing=null
  if(on){
   if(minute===659)minute=0
   playing=setInterval(()=>{
    if(document.hidden||!dialog.open||minute===659)return togglePlay(false)
    minute=Math.min(659,minute+2);render()
    if(minute===659)togglePlay(false)
   },150)
  }
  words('Play',on?'Ⅱ':'▶')
  const title=on?T('Pause','일시 정지','一時停止'):T('Play','재생','再生')
  el('Play').title=title;el('Play').setAttribute('aria-label',title)
  set('Play',on)
 }
 function draw(){
  view.draw({room:row.room,stack:false,run:data(),t:minute,layer:1,combined:true,
   colors:s=>s.lost?'#cf8734':s.people?'#248e86':s.watts?'#eac261':'#adc8d5',
   unit:s=>Math.round(s.watts)+' W'})
 }
 function render(){
  const v=elapsed(),state=data().history.get(row.room.id)[minute]
  const input=trial?v.right:v.left
  const status=v.missing?labels.gap:state.people?labels.resume+' '+state.people:state.standby?labels.standby:labels.empty
  words('Condition',stamp()+' · '+status)
  words('Watts',fmt(state.watts)+' W')
  words('HVAC',fmt(input.heat+input.cool)+' W')
  words('Temp',unit(state.temperature)+' °C')
  words('Air',fmt(state.co2)+' ppm')
  words('View',inside?labels.floor:labels.inside)
  words('Now',clockText())
  for(const [key,w] of [['Base',v.left],['Applied',v.right]])el(key).querySelector('b').textContent=fmt(w.total)+' W'
  scrub.value=minute
  scrub.setAttribute('aria-valuetext',clockText()+' · '+status+' · '+fmt(input.total)+' W')
  set('Base',!trial);set('Applied',trial)
  dialog.classList.toggle('applied',trial)
  words('Primary',reporting?T('Save report · CSV','보고서 저장 · CSV','報告を保存 · CSV'):trial?labels.owner+' →':T('Simulate controls','모의 조치 적용','対策を試す')+' →')
  draw()
 }
 function chart(){
  const path=key=>row.series.map((v,i)=>(i?'L':'M')+i+','+(96-89*v[key].total/Math.max(1,row.maxW)).toFixed(1)).join('')
  const bands=row.periods.map(([a,b])=>'<rect x="'+a+'" width="'+(b-a)+'" height="100" fill="currentColor" opacity=".09"/>').join('')
  dialog.querySelector('.caseTrack svg').innerHTML=bands+'<path d="'+path('left')+'"/><path d="'+path('right')+'"/>'
 }
 function jump(id,index){
  const b=el(id)
  b.disabled=index<0
  b.title=b.disabled?'':clock(index)
  b.onclick=()=>{togglePlay(false);minute=index;render()}
 }
 function updateAccount(){
  const r=row
  const save=r.delta.total
  const more=save<-.05
  words('Caption',stamp()+' · 08:00–19:00 '+(more?labels.added:labels.savings))
  words('Amount',unit(Math.abs(save)/1000,3)+' kWh')
  words('Percent',r.base.total>0?(more?'+':save>.05?'−':'')+unit(Math.abs(save/r.base.total)*100)+'%':'—')
  el('Percent').classList.toggle('add',more)
  const max=Math.max(r.base.total,r.next.total,1)
  el('Bars').innerHTML=[r.base,r.next].map((v,i)=>'<div><span>'+(i?labels.after:labels.before)+'</span><i>'+keys.slice(0,3).map(k=>'<em class="'+k+'" style="width:'+100*v[k]/max+'%"></em>').join('')+'</i></div>').join('')
  for(const k of keys){
   words('A'+k,unit(r.base[k]))
   words('B'+k,unit(r.next[k]))
   words('D'+k,diff(r.delta[k]))
   el('D'+k).classList.toggle('add',r.delta[k]<-.05)
  }
  const gap=r.missing?' · '+labels.gap+' '+r.missing+labels.minute:''
  const comfort=r.occupiedImpact==null?'—':unit(r.occupiedImpact,2)+' °C'
  words('Caution',T('Max occupied temperature difference ','재실 중 최대 온도 차이 ','在室時の最大温度差 ')+comfort+gap)
  words('Logic',T('Shading marks standby. ','음영은 절전 구간입니다. ','網掛けは節電区間。')+(settings.hvac&&inputs.policy.conditioning?T('Keep 20–24 °C while empty. ','빈방 냉난방 목표는 20~24°C입니다. ','空室時の空調目標は20～24°C。'):!inputs.policy.conditioning?T('HVAC is off. ','냉난방은 꺼져 있습니다. ','空調はオフ。'):'')+T('Unknown counts suspend standby.','인원을 알 수 없으면 절전을 멈춥니다.','人数不明時は節電を解除。'))
  const when=inputs.policy.forecast?.day||T('Example weather','예시 날씨','天気の例')
  words('Summary',stamp()+' · '+when+' · '+settings.delay+labels.minute+' · '+options[+el('Policy').value]+' · '+r.active+labels.minute+T(' in standby',' 절전',' 節電'))
  words('Limit',reporting?T('Simulation through 19:00. Excludes later recovery, fans and pumps. End temperature difference ','19시까지의 모의 결과입니다. 이후 복귀 부하와 팬·펌프는 제외합니다. 종료 시 온도 차이 ','19時までの試算です。以降の復帰負荷とファン・ポンプを除外。終了時の温度差 ')+unit(r.endDelta,2)+' °C':T('One simulated room · select a time to compare total watts.','선택한 방의 모의 결과입니다. 시각을 눌러 합산 전력을 비교하세요.','選択室の試算です。時刻を選んで合計電力を比較。'))
 }
 function pick(id,keepTime=false){
  togglePlay(false)
  row=comparison.rows.find(r=>r.room.id===id)||comparison.rows[0]
  el('Room').value=row.room.id
  const lit=row.series.findIndex(v=>v.standby&&v.left.lights>v.right.lights)
  const occupied=comparison.before.history.get(row.room.id)
  const returned=occupied.findIndex((s,i)=>i>0&&i<660&&row.series[i-1].standby&&s.people>0)
  if(!keepTime)minute=lit>=0?lit:row.peakIndex
  jump('Idle',lit)
  jump('Peak',row.peak>0?row.peakIndex:-1)
  jump('Return',returned)
  if(!keepTime){view.reset();inside=view.focus()}
  chart();updateAccount();render()
 }
 function recalculate(id){
  const n=+el('Policy').value
  settings={lights:n!==2,hvac:n!==1,delay:+el('Delay').value}
  comparison=evaluateStandby(inputs.policy,settings,inputs.heating,inputs.cooling)
  el('Room').replaceChildren(...comparison.rows.map(({room,delta})=>new Option(floors[room.f]+' / R'+room.id+' · '+diff(delta.total)+' Wh',room.id)))
  el('Best').disabled=comparison.rows[0].delta.total<=0
  pick(id)
 }
 function report(on){
  reporting=on;togglePlay(false)
  dialog.classList.toggle('reporting',on)
  el('Summary').hidden=!on
  for(const id of ['Room','Best'])el(id).disabled=on
  if(reporting)dialog.scrollTop=0
  words('Title',on?labels.owner:labels.field)
  words('Report',on?labels.back:labels.owner)
  if(on)trial=true
  updateAccount();render()
 }
 function save(){
  const lines=[
   [T('Simulation','모의 운영','シミュレーション'),stamp(),labels.before,labels.after,T('Change','증감','増減')],
   ...keys.map(k=>[labels[k],'Wh',row.base[k].toFixed(3),row.next[k].toFixed(3),(-row.delta[k]).toFixed(3)]),
   [T('Window','시간','時間'),'08:00–19:00'],
   [T('Delay (min)','대기 시간(분)','待機時間(分)'),settings.delay,options[+el('Policy').value]],
   [T('Missing (min)','인원 미상(분)','人数不明(分)'),row.missing],
   [T('Standby (min)','절전 시간(분)','節電時間(分)'),row.active],
   [T('Max occupied shift (°C)','재실 중 최대 온도 차이(°C)','在室時の最大温度差(°C)'),row.occupiedImpact?.toFixed(3)??'—'],
   ['COP',labels.heat,inputs.heating,labels.cool,inputs.cooling],
   [el('Summary').textContent],[el('Limit').textContent],
   [],['hh:mm',labels.before+' W',labels.after+' W',labels.lights+' W',labels.heat+' W',labels.cool+' W',labels.standby,labels.gap],
   ...row.series.map(({left,right,standby,missing},i)=>[clock(i),left.total.toFixed(3),right.total.toFixed(3),right.lights.toFixed(3),right.heat.toFixed(3),right.cool.toFixed(3),+standby,+missing])
  ]
  const csv=lines.map(line=>line.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
  a.download='standby-R'+row.room.id+'-'+lang+'.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function open(){
  if(dialog.open)return
  stop()
  const {heating,cooling}=consumption()
  inputs={policy:{...policy},heating,cooling}
  el('Delay').value='5';el('Policy').value='0'
  trial=reporting=false
  dialog.showModal()
  recalculate(room.id);report(false)
 }
 el('Room').onchange=()=>pick(+el('Room').value)
 el('Best').onclick=()=>pick(comparison.rows[0].room.id)
 el('Delay').onchange=el('Policy').onchange=()=>{trial=false;recalculate(row.room.id)}
 el('Base').onclick=()=>{trial=false;render()}
 el('Applied').onclick=()=>{trial=true;render()}
 el('Play').onclick=()=>togglePlay(!playing)
 scrub.oninput=()=>{togglePlay(false);minute=+scrub.value;render()}
 el('Primary').onclick=()=>{if(reporting)save();else if(trial)report(true);else{trial=true;render()}}
 el('Report').onclick=()=>report(!reporting)
 el('View').onclick=()=>{inside=view.focus();render()}
 el('Plus').onclick=()=>view.zoom(.83)
 el('Minus').onclick=()=>view.zoom(1/.83)
 el('Reset').onclick=()=>{view.reset();if(inside)view.focus();render()}
 el('Close').onclick=()=>dialog.close()
 dialog.onclose=()=>{
  togglePlay(false)
  if(location.hash==='#standby'&&location.protocol!=='file:'){
   url.hash='';history.replaceState(null,'',url)
  }
  entry.focus({preventScroll:true})
 }
 entry.onclick=open
 if(location.hash==='#standby')open()
 addEventListener('hashchange',()=>{if(location.hash==='#standby')open()})
})()
