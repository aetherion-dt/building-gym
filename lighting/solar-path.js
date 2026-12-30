'use strict'
// A one-day solar path stays in the same viewport as the room. Weather,
// time, dimming and blinds use the twin's existing controls and models.
;(()=>{
 const t=say
 const hourName=h=>String(h).padStart(2,'0')+':00'
 const degrees=a=>Math.round(a*180/Math.PI)
 const path=document.createElement('section')
 path.id='sunTrace'
 path.hidden=true
 path.translate=false
 path.setAttribute('aria-label',t('태양 고도와 조명','Sun elevation and lighting','太陽高度と照明'))
 const openLabel=t('햇빛 경로','Sun path','太陽の軌道')
 const explain=t('곡선을 눌러 시각을 바꾸세요','Sun elevation · choose an hour','太陽高度・線上で時刻を選択')
 const samples=[
  ['clear',t('맑음','Clear','晴れ')],['patch',t('오후 흐림','Cloudy PM','午後曇り')],
  ['rain',t('비','Rain','雨')],['fog',t('흐림','Overcast','曇り')]]
 const shade=t('블라인드','Blinds','ブラインド')
 const action=t('탈린 예보','Forecast','予報取得')
 path.innerHTML=`
 <div class="sunRibbon"><b id="traceOrigin"></b><span id="traceNow"></span>
 <button id="traceDone" aria-label="${t('햇빛 경로 닫기','Close sun path','軌道を閉じる')}">×</button></div>
 <div class="sunSteps">
  <button type="button" id="tracePlay" aria-pressed="false"></button>
  <div class="sunTrack">
   <svg viewBox="0 0 460 42" preserveAspectRatio="none" aria-hidden="true"></svg>
   <i></i>
   <input type="range" id="traceAt" min="0" max="23" step="1" aria-label="${explain}">
   <div aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
  </div>
  <div class="traceLight">
   <b id="traceLux"></b><span id="traceLamp"></span>
   <select id="traceFixture" aria-label="${t('조명 선택','Choose a light','照明を選択')}"></select>
  </div>
 </div>
 <div class="tracePeak">
  <button type="button" id="tracePeak"><span></span><strong></strong></button>
 </div>
 <div class="traceActions">
  <select id="traceSky" aria-label="${t('예시 날씨','Weather scenario','天候の例')}"></select>
  <select id="traceBlind" aria-label="${shade}"></select>
  <select id="traceFacing" aria-label="${t('창 방향','Window orientation','窓の向き')}"></select>
  <button id="traceFetch" >${action} ↓</button>
 </div>
 <div class="traceSummary"><div><strong id="traceWatts" aria-live="polite"></strong><a id="traceDay" hidden></a></div>
 <div class="traceInfo"><span id="traceBeam" hidden></span><div role="status" id="traceInfo"></div></div></div>
 <div class="tracePoints"><span>${t('조명별 출력','Output by light','照明別の出力')}</span>
 <div id="traceLights"></div></div>`
 const stage=cv.closest('.stage')
 const landscape=matchMedia('(orientation:landscape) and (min-width:600px) and (max-height:540px)')
 function frameDaylight(){
  requestAnimationFrame(()=>{
   if(open&&landscape.matches&&!path.hidden)stage.scrollIntoView({block:'start',behavior:'instant'})
  })
 }
 landscape.addEventListener('change',()=>{
  const bounds=stage.getBoundingClientRect()
  if(open&&bounds.bottom>60&&bounds.top<innerHeight)frameDaylight()
 })
 stage.append(path)
 const button=document.createElement('button')
 button.id='sunTraceOpen'
 button.textContent=openLabel
 button.setAttribute('aria-expanded','false')
 button.setAttribute('aria-controls',path.id)
 button.translate=false
 stage.append(button)
 const sky=$('traceSky'),blind=$('traceBlind'),fetchButton=$('traceFetch'),at=$('traceAt'),cycle=$('cycle')
 const status=$('traceInfo'),timeline=path.querySelector('svg')
 const facing=$('traceFacing')
 for(const [v,name] of [
  ['ifc',t('창 · IFC','Window · IFC','窓 · IFC')],
  ['90',t('동향','East','東向き')],['180',t('남향','South','南向き')],
  ['270',t('서향','West','西向き')],['0',t('북향','North','北向き')]
 ])facing.add(new Option(name+(v==='ifc'?'':' · '+v+'°'),v))
 for(const [v,name] of samples)sky.add(new Option(name,v))
 for(const v of ['1','.45','.12']){
  blind.add(new Option(shade+' '+Math.round(+v*100)+'%',v))
 }
 let open=false,active=false,wasPlaying=false,last='',notice='',previous=''
 function toggle(on){
  if(on&&drill)return
  open=on
  button.setAttribute('aria-expanded',String(on))
  if(on){
   wasPlaying=cycle.checked
   notice=''
   last=''
  }else{
   if(!wasPlaying&&cycle.checked)stop()
   wasPlaying=false
  }
  schedule()
 }
 function move(h){
  if(drill)return
  stop();$('hour').value=h
  renew()
 }
 button.onclick=()=>{toggle(true);frameDaylight();requestAnimationFrame(()=>at.focus({preventScroll:true}))}
 function done(){
  toggle(false)
  requestAnimationFrame(()=>button.focus({preventScroll:true}))
 }
 $('traceDone').onclick=done
 path.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();done()}}
 at.oninput=()=>move(+at.value)
 $('tracePlay').onclick=()=>{
  if(drill)return
  cycle.click()
  schedule()
 }
 for(const [local,id] of [[sky,'sky'],[blind,'blind'],[facing,'facing']])local.onchange=()=>{
  if(drill)return
  notice=''
  $(id).value=local.value
  $(id).dispatchEvent(new Event('change',{bubbles:true}))
 }
 fetchButton.onclick=async()=>{
  if(drill||fetchButton.disabled)return
  notice=''
  fetchButton.disabled=true
  const job=$('fetchWeather').onclick()
  schedule()
  await job
  fetchButton.disabled=false
  if(!window.weatherHour?.(hr()))notice=t('예보를 적용하지 못해 기존 조건을 유지합니다','No forecast applied · settings kept','予報は未適用・条件は維持')
  schedule()
 }
 function readout(id,value){
  if($(id).textContent!==value)$(id).textContent=value
 }
 function writeSource(text,met){
  const key=text+met
  if(key===previous)return
  previous=key
  status.replaceChildren()
  if(met){
   const a=document.createElement('a')
   a.href='https://www.met.no/en'
   a.target='_blank';a.rel='noopener'
   a.textContent='MET Norway ↗'
   status.append(a,' · ')
  }
  status.append(text)
 }
 const peakButton=$('tracePeak')
 let peakHour=null
 peakButton.onclick=()=>{if(peakHour!==null)move(peakHour)}
 function fixtureProfile(i){
  const day=fixtureDaylight(current,i)
  peakHour=day?.hour??null
  peakButton.disabled=peakHour===null
  const label='L'+(i+1)+' · '+t('자연광 최대','Peak daylight','昼光のピーク')
  const value=!day?t('자료 부족','Incomplete','データ不足'):peakHour===null?
   t('자연광 없음','No daylight','昼光なし'):hourName(peakHour)+' · '+fig(day.peak)+' lx →'
  const [name,reading]=peakButton.children
  if(name.textContent!==label)name.textContent=label
  if(reading.textContent!==value)reading.textContent=value
  const help=label+' · '+value.replace(' →','')+(peakHour===null?'':t(' · 이 시각으로 이동',' · Jump to this hour',' · この時刻へ移動'))
  if(peakButton.title!==help){peakButton.title=help;peakButton.setAttribute('aria-label',help)}
  return day
 }
 const lights=$('traceLights'),picker=$('traceFixture')
 picker.onchange=()=>window.interior.inspect(picker.selectedIndex)
 const marker={room:0,index:-1,width:0}
 function showFixture(lux,power,index){
  if(picker.length!==power.length){
   picker.replaceChildren()
   for(const k of power.keys())picker.add(new Option('L'+(k+1),String(k+1)))
   picker.disabled=power.length===1
  }
  for(const k of power.keys()){
   const option=picker.options[k],text='L'+(k+1)+' · '+power[k]+'% · '+fig(lux[k])+' lx'
   if(option.textContent!==text)option.textContent=text
  }
  if(picker.selectedIndex!==index)picker.selectedIndex=index
  if(landscape.matches||stage.clientWidth>=680)sensors(lux,power,index)
 }
 lights.onclick=e=>{
  const hit=e.target.closest('button')
  if(hit)window.interior.inspect(+hit.dataset.index)
 }
 function sensors(lux,power,selected){
  if(lights.children.length!==power.length){
   lights.replaceChildren()
   for(const k of power.keys()){
    const b=document.createElement('button')
    b.type='button';b.dataset.index=k
    b.innerHTML='<i><i></i></i><span></span><b>L'+(k+1)+'</b>'
    lights.append(b)
   }
  }
  for(const [k,b] of Array.from(lights.children).entries()){
   const powerText=power[k]+'%'
   const value='L'+(k+1)+' · '+fig(lux[k])+' lx · '+powerText
   if(b.title!==value){
    b.title=value
    b.setAttribute('aria-label',value)
    b.querySelector('span').textContent=powerText
    b.style.setProperty('--output',powerText)
   }
   b.setAttribute('aria-pressed',String(k===selected))
  }
  // Keep the selected bar visible without scrolling the page or interrupting a manual swipe.
  if(marker.room!==current.id||marker.index!==selected||marker.width!==lights.clientWidth){
   const item=lights.children[selected]
   lights.scrollLeft+=item.getBoundingClientRect().left-lights.getBoundingClientRect().left+(item.offsetWidth-lights.clientWidth)/2
   Object.assign(marker,{room:current.id,index:selected,width:lights.clientWidth})
  }
 }
 function show(h,lux,power,i,beam){
  showFixture(lux,power,i)
  const hour=window.weatherHour?.(h),a=sun(h),alt=degrees(a.altitude)
  const label=t('구름 ','Clouds ','雲量 ')+Math.round(100*a.clouds)+'%'
  const source=window.weatherSource?.()
  const busy=source?.busy
  const skyKey=$('sky').value
  if(['met','custom'].includes(skyKey)&&!sky.querySelector('[value="'+skyKey+'"]')){
   sky.add(new Option(skyKey==='met'?t('탈린 예보','Forecast','タリン予報'):'CSV',skyKey))
  }
  sky.value=skyKey
  blind.value=$('blind').value
  facing.value=$('facing').value
  readout('traceWatts','R'+current.id+' · '+t('모의','Sim','模擬')+' '+fig(watts(current,avg(power)),1)+' W')
  fetchButton.disabled=!!busy
  fetchButton.classList.toggle('updating',!!busy)
  readout('traceFetch',busy?t('수신 중…','Loading…','受信中…'):action+' ↓')
  const sourceName=hour?(source?.old?t('이전 예보','Old forecast','以前の予報'):t('예보','Forecast','予報')):
   skyKey==='custom'?'CSV':t('모의','Sim','模擬')
  readout('traceOrigin',sourceName+' · '+hourName(h))
  readout('traceNow',(a.altitude>0?t('태양 ','Sun ','高度 ')+Math.max(0,alt)+'°':t('밤','Night','夜間'))+' · '+label)
  readout('traceLamp','L'+(i+1)+' · '+power[i]+'%')
  readout('traceLux',fig(lux[i])+' lx')
  const now=hour?source.format(hour.time).slice(0,5)+' · '+hour.temp+' °C · '+t('발표 ','Issued ','発表 ')+source.format(source.stamp):''
  const hint=t('곡선은 태양 고도 · 막대는 구름의 양','Sun elevation curve · bars show cloud cover','曲線は太陽高度・棒は雲量')
  const direct=$('traceBeam')
  direct.hidden=!beam
  if(beam){
   const reason={
    night:t('해가 진 뒤','Night','日没後'),
    behind:t('해가 창 반대편에 있음','Sun behind wall','窓の反対側'),
    weak:t('거의 없음','Negligible','ごく弱い'),
    cloud:t('구름에 가림','Cloud cover','雲で減衰'),
    shade:t('블라인드에 가림','Blinds','ブラインドで減衰'),
    sun:t('창으로 들어옴','Sun facing window','窓側から入射')
   }[beam.state]
   direct.dataset.state=beam.state
   readout('traceBeam','L'+(i+1)+' · '+t('직사광','Direct','直射光')+' '+fig(beam.lx)+' lx · '+reason)
  }
  writeSource(notice||now||(beam?'':hint),!!hour)
  const running=cycle.checked
  $('tracePlay').setAttribute('aria-pressed',String(running))
  readout('tracePlay',running?'Ⅱ':'▶')
  $('tracePlay').setAttribute('aria-label',running?t('일시 정지','Pause','一時停止'):t('하루 재생','Play day','1日を再生'))
  at.value=h
  at.setAttribute('aria-valuetext',hourName(h)+' · '+$('traceNow').textContent+' · '+$('traceLux').textContent)
  const scale=t('실선은 태양 고도, 막대는 구름의 양입니다. 점선은 선택한 지점의 자연광이 하루 최댓값의 몇 %인지 보여 줍니다.','Solid line: sun elevation. Dashed line: daylight relative to the selected point’s peak. Bars: cloud cover.','実線は太陽高度、破線は選択地点の最大昼光照度に対する割合、棒は雲量')
  if(at.title!==scale){at.title=scale;at.setAttribute('aria-description',scale)}
  const series=range24.map(k=>sun(k))
  const y=s=>37-32*Math.max(0,s.altitude*180/Math.PI)/65
  const stamp=[current.id,i,$('facing').value,$('blind').value,...series.map(s=>[s.altitude,s.az,s.clouds])].join('/')
  if(last!==stamp){
   const points=series.map((s,k)=>k*20+','+y(s)).join(' ')
   const bars=series.map((s,k)=>'<rect x="'+(k*20-5)+'" y="'+(40-s.clouds*33)+'" width="10" height="'+s.clouds*33+'" rx="2"/>').join('')
   timeline.innerHTML='<g fill="var(--soft)" opacity=".28">'+bars+'</g><polygon points="0,37 '+points+' 460,37" fill="#ffc851" opacity=".29"/>'+
    '<polyline points="'+points+'" stroke="#b3740a" stroke-width="2" vector-effect="non-scaling-stroke" fill="none"/>'
   const day=fixtureProfile(i)
   if(day?.peak>0){
    // A separate, relative scale for the selected light, without changing the elevation cursor.
    const points=day.values.map((lx,k)=>k*20+','+(37-32*lx/day.peak).toFixed(2)).join(' ')
    timeline.insertAdjacentHTML('beforeend','<polyline class="traceProfile" points="'+points+'" fill="none" stroke="var(--key)" stroke-width="1.8" stroke-dasharray="4 2" vector-effect="non-scaling-stroke"/>')
   }
   last=stamp
  }
  path.style.setProperty('--solarX',100*h/23+'%')
  path.style.setProperty('--solarY',y(a)+'px')
  path.classList.toggle('isNight',a.altitude<=0)
 }
 window.sunTrace=(visible,lux,power,i,beam)=>{
  if(!visible||drill){
   if(open)toggle(false)
   active=false
   button.hidden=path.hidden=true
   return 0
  }
  if(!active){
   active=true
   if(location.hash==='#inside'&&new URLSearchParams(location.search).get('sun')==='1'){
    open=true
    frameDaylight()
    const url=new URL(location.href)
    url.searchParams.delete('sun')
    history.replaceState(history.state,'',url)
   }
  }
  button.hidden=open;path.hidden=!open
  button.setAttribute('aria-expanded',String(open))
  if(!open){marker.index=-1;return 0}
  show(hr(),lux,power,i,beam)
  const side=landscape.matches||(path.offsetWidth===312&&stage.clientWidth>=680)
  return side?{left:path.offsetLeft+path.offsetWidth+8,top:7}:{left:0,top:path.offsetHeight+8}
 }
})()
