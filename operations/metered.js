'use strict'
;(()=>{
 const id='meteredStudy', panel=document.getElementById(id)
 const {mount,t,num,pct,stat}=fieldPanel(id)
 const min=t('분',' min','分')
 const spaces=[t('강의실','Lecture room','講義室'),t('사무실','Office','オフィス'),t('도서관','Library','図書館')]
 const rooms=meteredRooms.map((_,i)=>[String(i),'SDE4 · '+spaces[Math.floor(i/2)]+' '+(i+1)])
 const metrics=[t('조명 전력','Lighting','照明電力'),t('센서 조도','Illuminance','センサー照度'),t('재실 인원','Occupants','在室人数')]
 const units=[' W',' lx',t('명',' people','人')]
 const clock=i=>String(Math.floor(i/4)).padStart(2,'0')+':'+String(i%4*15).padStart(2,'0')
 const play=t('재생','Play','再生'),pause=t('일시정지','Pause','一時停止')
 let tick=null,index=48,profile
 function stop(){
  clearInterval(tick)
  tick=null
  const b=panel.querySelector('.clockPlay')
  if(b)b.textContent=play
 }
 function strip(j){
  const values=profile.map(p=>p[j+1]), peak=Math.max(1,...values)
  const y=v=>57-52*v/peak
  const path=values.map((v,i)=>(i?'L':'M')+(i*10+5)+' '+y(v).toFixed(2)).join(' ')
  const color=['accent','error','alt'][j]
  return `<div class="signal"><div>${metrics[j]}<strong></strong></div>
   <svg viewBox="0 0 960 60" preserveAspectRatio="none" aria-hidden="true" fill="none">
    <path d="M0 57H960 M240 0V60 M480 0V60 M720 0V60" stroke="var(--edge)" vector-effect="non-scaling-stroke"/>
    <path d="${path} L955 57 H5 Z" fill="var(--${color})" opacity=".13"/>
    <path d="${path}" stroke="var(--${color})" stroke-width="2" vector-effect="non-scaling-stroke"/>
    <line x1="0" x2="0" y1="0" y2="60" stroke="var(--fg)" stroke-width="1.5" vector-effect="non-scaling-stroke"/>
   </svg></div>`
 }
 function show(){
  const slot=profile[index], label=clock(index)+'–'+clock(index+1)
  const input=panel.querySelector('input')
  input.value=index
  input.setAttribute('aria-valuetext',label)
  panel.querySelector('time').textContent=label
  panel.querySelector('.meterN').textContent='n = '+slot[0]
  panel.querySelectorAll('.signal').forEach((e,j)=>{
   e.querySelector('strong').textContent=slot[j+1].toFixed(1)+units[j]
   const line=e.querySelector('line')
   line.setAttribute('x1',index*10+5)
   line.setAttribute('x2',index*10+5)
  })
 }
 mount(t('빈방에서 쓴 조명 전력량은?','How much lighting energy was used while empty?','空室時の照明電力量は？'),
 t('싱가포르 국립대 5개 공간에서 퇴실 후 소비량과 하루 평균 패턴을 비교하세요.','Explore five spaces at the National University of Singapore. Adjust how long a room must stay empty before counting energy.','シンガポール国立大学の5室の記録です。無人が続いてからの消費量を確認できます。'),
 [[t('공간','Space','部屋'),rooms,'3'],[t('퇴실 후 대기','Vacancy delay','退室後の待機'),[0,10,15,30,60].map(x=>[String(x),x+min]),'15'],
 [t('조도 시각','Light sensor clock','照度の時刻'),[['0',t('+8시간 가정','Assume +8 h','＋8時間と仮定')],['1',t('원본 그대로','As published','原データ')]]]],
 (room,delay,mode)=>{
  stop()
  const r=meteredRooms[room][mode]
  profile=r.profile
  const [energy,n,lux]=r.waits[delay]
  return {body:`<div class="stats">${stat(t('대기 후 빈방 소비','Vacant after delay','待機後の空室消費'),energy.toFixed(1)+' kWh')}${stat(t('전체 조명 중 비중','Share of lighting','全照明に占める割合'),pct(energy/r.total))}${stat(t('해당 구간 평균 조도','Mean light when vacant','該当区間の平均照度'),lux.toFixed(1)+' lx')}</div>
   <p>${r.days}${t('일 합계',' days in total','日間の合計')} ${r.total.toFixed(1)} kWh · ${t('조도 표본','Vacant light samples','空室時の照度標本')} ${num(n)} · <b>${t('절감량은 미확인','Savings unknown','削減量は未確認')}</b></p>
   <div class="dayPlot" aria-live="off">
    <div class="meterHead"><b>${t('전체 시간대 평균','Daily profile','時間帯別の平均')} · SGT</b><time></time><span class="meterN"></span><button type="button" class="clockPlay">${play}</button></div>
    ${metrics.map((_,j)=>strip(j)).join('')}
    <div class="meterAxis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    <input type="range" min="0" max="95" step="1" aria-label="${t('현지 시각','Local time','現地時刻')}">
   </div>
   <p>${t('그래프는 대기 설정과 관계없이 세 신호가 모두 있는 5분 표본을 15분 단위로 평균합니다. 각 그래프의 세로축은 0부터 해당 지표의 최댓값까지입니다.','15-minute means from all complete five-minute samples, independent of the delay. Each chart spans zero to its own peak.','待機設定にかかわらず3項目が揃った5分標本を15分ごとに平均。縦軸はそれぞれ0から最大値です。')} ${num(r.n-r.missing)} / ${num(r.n)}</p>`,
  note:`<p>2021-09-07 – 12-23 · UTC+8 · Z. D. Tekler et al. · <a href="https://doi.org/10.6084/m9.figshare.19234530.v7">ROBOD v7</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
   <p>${t('야간 조도 피크를 고려해 실내 센서 시각에 8시간을 더한 경우와 원본을 비교합니다. 전력량과 인원 시각은 그대로입니다. 기록 공백에서 대기를 초기화하고 조도가 없어도 전력량을 합산합니다. 센서 조도는 책상 밝기와 다를 수 있습니다.','Compare an eight-hour shift of the indoor sensor clock against the original night peaks. Energy and occupancy clocks stay fixed. Gaps reset the wait. Energy includes intervals without lux. The sensor may differ from the work plane.','深夜の照度ピークを考慮し、センサー時刻に8時間を加えた場合と原本を比較します。電力と人数の時刻は固定です。欠測で待機をリセットし、照度欠測時も電力量を集計します。センサー値は机上照度と異なる場合があります。')} <a href="https://doi.org/10.5281/zenodo.24363981">Lura et al.</a></p>`}
 })
 panel.addEventListener('change',e=>{if(e.target.matches('select'))show()})
 panel.addEventListener('input',e=>{if(e.target.matches('input')){stop();index=+e.target.value;show()}})
 panel.addEventListener('click',e=>{
  if(e.target.matches('.clockPlay')){
   if(tick)return stop()
   e.target.textContent=pause
   tick=setInterval(()=>{
    if(document.hidden||!panel.getClientRects().length||index===95)return stop()
    index++
    show()
   },400)
   index=index===95?0:index+1
   show()
  }
  const svg=e.target.closest('svg')
  if(svg){
   stop()
   const r=svg.getBoundingClientRect()
   index=Math.min(95,Math.max(0,Math.floor((e.clientX-r.left)/r.width*96)))
   show()
  }
 })
 show()
 const button=document.getElementById('toMeter')
 button.textContent=t('조명 전력·조도·재실 →','Lighting, lux and occupancy →','照明電力・照度・在室 →')
 button.onclick=()=>{location.hash=id;panel.focus()}
})()
