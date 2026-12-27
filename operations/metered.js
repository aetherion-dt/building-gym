'use strict'
;(()=>{
 const id='meteredStudy', panel=document.getElementById(id)
 const {mount,t,num,pct}=fieldPanel(id)
 const min=t('분',' min','分')
 const spaces=[t('강의실','Lecture room','講義室'),t('사무실','Office','オフィス'),t('도서관','Library','図書館')]
 const rooms=meteredRooms.map((_,i)=>[String(i),spaces[Math.floor(i/2)]+' '+(i+1)])
 const metrics=[t('조명 전력','Lighting','照明電力'),t('센서 조도','Illuminance','センサー照度'),t('재실 인원','Occupants','在室人数')]
 const units=[' W',' lx',t('명',' people','人')]
 const clock=i=>String(Math.floor(i/4)).padStart(2,'0')+':'+String(i%4*15).padStart(2,'0')
 const play=t('재생','Play','再生'),pause=t('정지','Pause','一時停止')
 const q=s=>panel.querySelector(s)
 let tick=null,index=48,profile,peaks
 function stop(){
  clearInterval(tick)
  tick=null
  const b=q('.clockPlay')
  if(b){b.textContent=play;b.setAttribute('aria-pressed','false')}
 }
 function strip(j){
  const values=profile.map(p=>p[j+1])
  const y=v=>60-53*v/peaks[j]
  const path=values.map((v,i)=>(i?'L':'M')+(i*10+5)+' '+y(v).toFixed(2)).join(' ')
  const area=`<path d="${path} L955 60 H5 Z" fill="url(#trace${j})"/>`
  const columns=values.map((v,i)=>`<path d="M${i*10+5} 60V${y(v).toFixed(2)}" stroke="currentColor" opacity=".55" stroke-width="7"/>`).join('')
  return `<div class="signal sig${j}"><div><span>${metrics[j]}</span><strong></strong></div>
   <div class="trace"><svg viewBox="0 0 960 64" preserveAspectRatio="none" aria-hidden="true" fill="none">
    <defs><linearGradient id="trace${j}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".26"/><stop offset="1" stop-color="currentColor" stop-opacity=".03"/></linearGradient></defs>
    <path d="M0 60H960 M0 0V60 M240 0V60 M480 0V60 M720 0V60 M960 0V60" stroke="var(--edge)" vector-effect="non-scaling-stroke"/>
    ${j===2?columns:area}
    <path d="${path}" stroke="currentColor" stroke-linejoin="round" stroke-width="${j===2?1:2}" vector-effect="non-scaling-stroke"/>
   </svg><i></i></div></div>`
 }
 function show(){
  const slot=profile[index],label=clock(index)+'–'+clock(index+1)
  const input=q('.dayPlot input')
  input.value=index
  input.setAttribute('aria-valuetext',label)
  q('time').textContent=label
  q('.meterN').textContent='n = '+slot[0]
  const at=(index+.5)/96*100
  const stage=q('.lightStage')
  stage.style.setProperty('--power',slot[1]/peaks[0])
  stage.style.setProperty('--light',slot[2]/peaks[1])
  stage.style.setProperty('--ambient',.49+.36*slot[2]/peaks[1]+.15*slot[1]/peaks[0])
  q('.dayPlot').style.setProperty('--at',at+'%')
  panel.querySelectorAll('.signal').forEach((e,j)=>{
   e.querySelector('strong').textContent=slot[j+1].toFixed(1)+units[j]
   e.querySelector('i').style.top=(60-53*slot[j+1]/peaks[j])/64*100+'%'
  })
  panel.querySelectorAll('[data-jump]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.jump===index)))
 }
 const daily=t('시간대별 평균','Daily profile','時間帯別の平均')
 const target=t('전력 최고','Peak power','最大電力')
 const people=t('인원 최다','Most people','最多人数')
 mount(t('조명 전력과 인원의 하루 변화','Do peak lighting power and occupancy coincide?','照明電力と在室人数の一日'),
 t('전력 최고와 인원 최다를 번갈아 눌러 보세요.','Jump between peak power and peak occupancy.','2つのピークを比べましょう。'),
 [[t('공간','Room','部屋'),rooms,'3'],[t('퇴실 후 대기','Vacancy delay','退室後の待機'),[0,10,15,30,60].map(x=>[String(x),x+min]),'15'],
 [t('조도 시각','Sensor clock','照度の時刻'),[['0',t('+8시간 가정','Assume +8 h','＋8時間と仮定')],['1',t('원본 그대로','As published','原データ')]]]],
 (room,delay,mode)=>{
  stop()
  const r=meteredRooms[room][mode]
  profile=r.profile
  peaks=metrics.map((_,j)=>Math.max(...profile.map(p=>p[j+1])))
  const peak=j=>profile.findIndex(p=>p[j+1]===peaks[j])
  const [energy,n,lux]=r.waits[delay]
  const tips=t('조명은 전력, 실내 밝기는 센서 조도의 상대값을 나타냅니다.','Fixture glow tracks relative power. Room brightness follows relative sensor lux.','照明の光は電力、室内の明るさは照度の相対値に連動します。')
  const grid=t('세 그래프는 각 지표의 0~최댓값을 표시합니다. 대기 설정은 빈방 집계에만 적용됩니다.','Each trace runs from zero to its own peak. The wait changes only the vacancy totals.','縦軸は各指標の0から最大値まで。待機時間は空室の集計だけに反映します。')
  const area=t('공간 예시','Illustration','空間イメージ')
  return {body:`<div class="dayPlot" aria-live="off">
    <div class="lightStage">
     <div class="layerTitle">${area} · ${rooms[room][1]}</div>
     ${lightSection(Number(room))}
     <div class="stageCaption">${tips}</div>
    </div>
    <div class="chartDesk">
     <div class="meterHead"><div><b>${daily} · SGT</b><time></time></div><span class="meterN"></span><button type="button" aria-pressed="false" class="clockPlay">${play}</button></div>
     <div class="profiles">${metrics.map((_,j)=>strip(j)).join('')}</div>
     <div class="meterAxis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
     <input type="range" min="0" max="95" step="1" aria-label="${t('현지 시각','Local time','現地時刻')}">
     <div class="peakChoices">${[[target,0],[people,2]].map(([name,j])=>`<button type="button" data-jump="${peak(j)}">${name} <b>${clock(peak(j))}</b></button>`).join('')}</div>
    </div>
   </div>
   <div class="vacancy">
    <div class="datum"><span>${t('빈방','Vacant','空室')} · ${delay+min} ${t('이후','onward','経過後')}</span><strong>${energy.toFixed(1)} kWh</strong></div>
    <div class="portion"><div>${t('조명 소비량 중','Share of','総照明電力量')} ${r.total.toFixed(1)} kWh <b>${pct(energy/r.total)}</b></div><progress max="${r.total}" value="${energy}" aria-label="${t('빈방 소비 비중','Vacant share','空室消費率')}"></progress></div>
    <div class="datum"><span>${t('빈방 평균 조도','Mean vacant light','空室の平均照度')}</span><strong>${lux.toFixed(1)} lx</strong></div>
   </div><p>${r.days}${t('일간 집계 · 빈방에서 사용한 전력량입니다. 실제 절감 가능량은 별도 확인이 필요합니다.',' days recorded · Vacancy use alone cannot establish savings.','日間の集計 · 空室時の消費量から削減可能量は確定できません。')}</p>`,
  note:`<p>${grid} ${t('15분 단위 평균에 사용한 5분 표본','Five-minute samples in 15-minute means','15分平均に使用した5分標本')} ${num(r.n-r.missing)} / ${num(r.n)} · ${t('빈방 조도 표본','Vacant light samples','空室時の照度標本')} ${num(n)}</p><p>National University of Singapore · SDE4 · 2021-09-07 – 12-23 · UTC+8 · Z. D. Tekler et al. · <a href="https://doi.org/10.6084/m9.figshare.19234530.v7">ROBOD v7</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
   <p>${t('야간 조도 피크를 고려해 실내 센서 시각에 8시간을 더한 경우와 원본을 비교합니다. 전력량과 인원 시각은 그대로입니다. 기록 공백에서 대기를 초기화하고 조도가 없어도 전력량을 합산합니다. 센서 조도는 책상 밝기와 다를 수 있습니다.','Compare an eight-hour shift of the indoor sensor clock against the original night peaks. Energy and occupancy clocks stay fixed. Gaps reset the wait. Energy includes intervals without lux. The sensor may differ from the work plane.','深夜の照度ピークを考慮し、センサー時刻に8時間を加えた場合と原本を比較します。電力と人数の時刻は固定です。欠測で待機をリセットし、照度欠測時も電力量を集計します。センサー値は机上照度と異なる場合があります。')} <a href="https://doi.org/10.5281/zenodo.24363981">Lura et al.</a></p>`}
 })
 // Keep the delay beside the only figures it affects, outside the chart controls.
 const row=document.createElement('div')
 row.className='delayRow'
 const totals=document.createElement('div')
 totals.className='delayTotals'
 totals.setAttribute('aria-live','polite')
 row.append(panel.querySelectorAll('.filters label')[1],totals)
 q('.result').after(row)
 function update(){
  totals.replaceChildren(q('.result .vacancy'),q('.result p'))
  show()
 }
 panel.addEventListener('change',e=>{if(e.target.matches('select'))update()})
 panel.addEventListener('input',e=>{if(e.target.matches('input')){stop();index=+e.target.value;show()}})
 panel.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(b?.dataset.jump){stop();index=+b.dataset.jump;show();return}
  if(b?.matches('.clockPlay')){
   if(tick)return stop()
   b.textContent=pause
   b.setAttribute('aria-pressed','true')
   tick=setInterval(()=>{
    if(document.hidden||!panel.getClientRects().length)return stop()
    if(index===95){stop();panel.dispatchEvent(new Event('replayend',{bubbles:true}));return}
    index++
    show()
   },480)
   index=index===95?0:index+1
   show()
  }
 })
 function scrub(e){
  const trace=e.target.closest('.trace')
  if(!trace)return
  const r=trace.getBoundingClientRect()
  stop()
  index=Math.min(95,Math.max(0,Math.floor((e.clientX-r.left)/r.width*96)))
  show()
 }
 panel.addEventListener('pointerdown',e=>{
  const trace=e.target.closest('.trace')
  if(!trace||!e.isPrimary||e.button!==0)return
  trace.setPointerCapture(e.pointerId)
  scrub(e)
 })
 panel.addEventListener('pointermove',e=>{if(e.target.hasPointerCapture(e.pointerId))scrub(e)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 update()
 const button=document.getElementById('toMeter')
 button.textContent=t('조명 전력·조도·재실 →','Lighting, lux and occupancy →','照明電力・照度・在室 →')
 button.onclick=()=>{location.hash=id;panel.focus()}
})()
