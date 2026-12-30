'use strict'
let traces,integrals,showTotals=false
function setupMonitor(){
 setText('timeLabel',tr('Simulated time','모의 시각','模擬時刻'))
 label('speed',tr('Playback speed','재생 속도','再生速度'))
 const groups=[tr('Lights','조명','照明'),tr('Heating','난방','暖房'),tr('Cooling','냉방','冷房')]
 $('powerKey').innerHTML=groups.map((v,i)=>'<span><i class="dot '+['lights','heat','cool'][i]+'"></i>'+v+' <b id="usage'+i+'"></b></span>').join('')
 setText('powerLabel',tr('24 rooms','24개 방의 전력','24室の電力'))
 setText('airLabel',tr('Max CO₂','최고 CO₂','最大CO₂'))
 ;[1,2,6].forEach((n,i)=>$('speed').options[i].textContent=tr(n+' min / step',n+'분씩',n+'分ずつ'))
 const tools=document.createElement('div')
 tools.id='traceTools'
 tools.innerHTML='<div class="tabs" id="traceType"></div><strong id="netNow"></strong>'
 $('powerKey').before(tools)
 tools.children[0].after($('powerKey'))
 const readout=document.createElement('div')
 readout.id='energyRead';readout.hidden=true
 readout.innerHTML='<span></span><span></span><b>kWh</b>'
 $('powerKey').after(readout)
 tabs('traceType',[tr('Power','현재 전력','電力'),tr('Since 08:00','누적 전력량','積算電力量')],i=>{
  showTotals=!!i
  graph();updateMonitor(run.totals[t])
 })
 $('seatBar').innerHTML='<i></i>'.repeat(16)
 $('play').setAttribute('aria-controls','time')
}
function playState(){
 window.gridPlayback?.()
 $('play').setAttribute('aria-pressed',String(!!handle))
 setText('pace',handle?tr('Playing','재생 중','再生中'):t===660?tr('Ended','재생 완료','終了'):tr('Paused','일시 정지','一時停止'))
}
function graph(){
 const {heating,cooling}=consumption()
 traces=run.totals.map((a,i)=>{
  const loads=[a.watts,0,0]
  for(const series of run.history.values()){
   const v=series[i].hvac
   loads[v>0?1:2]+=v>0?v/heating:-v/cooling
  }
  return loads
 })
 const full=$('baseType').value==='full'
 const baseLabel=full?tr('All day','종일 점등','終日点灯'):tr('Booking','예약 점등','予約点灯')
 $('energyRead').children[1].dataset.label=baseLabel
 $('netNow').title=tr('Since 08:00 compared with ','오전 8시 이후 누적 전력량 비교 기준 · ','8時からの比較対象 · ')+baseLabel
 integrals=[[0,0]]
 for(let i=0;i<660;i++){
  let baseline=0
  for(const series of run.history.values()){
   const r=series[i]
   baseline+=electric(full?r.allWatts:r.bookedWatts,full?r.allHVAC:r.bookedHVAC,heating,cooling).total
  }
  const now=traces[i].reduce((a,b)=>a+b)
  integrals.push([integrals[i][0]+now/60000,integrals[i][1]+baseline/60000])
 }
 active('traceType',showTotals?1:0)
 $('energyRead').hidden=!showTotals
 $('powerKey').hidden=showTotals
 const max=Math.max(1,...traces.map(row=>row.reduce((x,y)=>x+y)))
 const cumulative=traces.map(()=>0)
 const peak=Math.max(1,...integrals[660])
 const lines=[1,0].map(k=>{
  const d=integrals.map((pair,i)=>(i?'L':'M')+i+','+(39-37*pair[k]/peak).toFixed(2)).join('')
  const ink=k?'#526983':'#087565'
  return '<path d="'+d+'" vector-effect="non-scaling-stroke" stroke-width="2.2" stroke="'+ink+'" fill="none" '+(k?'stroke-dasharray="5 4"':'')+'/>'
 }).join('')
 const bands=['#d8a122','#d86842','#3384ba'].map((color,k)=>{
  const coord=(v,i)=>i+','+(39-37*v/max).toFixed(1)
  const bottom=cumulative.map(coord).reverse()
  const top=traces.map((v,i)=>coord(cumulative[i]+=v[k],i))
  return '<polygon fill="'+color+'" points="'+top.concat(bottom).join(' ')+'"/>'
 }).join('')
 $('spark').innerHTML=(showTotals?lines:bands)+'<rect id="future" y="0" height="40"/><path id="cursor" vector-effect="non-scaling-stroke"/>'
}
function updateMonitor(a){
 const values=traces[t],sum=values.reduce((x,y)=>x+y)
 const first=100*values[0]/(sum||1),second=first+100*values[1]/(sum||1)
 $('ring').style.background=sum?'conic-gradient(#d8a122 '+first+'%,#d86842 0 '+second+'%,#3384ba 0)':'#cdd9de'
 setText('power',(sum/1000).toFixed(2)+' kW')
 values.forEach((n,i)=>setText('usage'+i,(n/1000).toFixed(2)))
 $('future').setAttribute('x',t);$('future').setAttribute('width',660-t)
 $('cursor').setAttribute('d','M'+t+' 0v40')
 const [used,reference]=integrals[t]
 const diff=Number((reference-used).toFixed(2))
 const label=diff<0?tr('Extra','누적 초과','超過'):tr('Saved','누적 절감','削減')
 setText('netNow',label+' '+Math.abs(diff).toFixed(2)+' kWh')
 $('netNow').classList.toggle('extraUse',diff<0)
 const [now,ref]=$('energyRead').children
 now.textContent=tr('Model','운영','運用')+' '+used.toFixed(2)
 ref.textContent=ref.dataset.label+' '+reference.toFixed(2)
 const hours=8+Math.floor(t/60)
 const period=hours>=12?tr('PM','오후','午後'):tr('AM','오전','午前')
 setText('periodName',period)
 setText('at',String(hours%12||12).padStart(2,'0')+clock(t).slice(2))
 time.setAttribute('aria-valuetext',period+' '+$('at').textContent)
 playState()
 setText('presenceLabel',a.unknown?tr(a.unknown+' room offline',a.unknown+'실 미확인',a.unknown+'室不明'):tr('Occupancy','재실 인원','在室人数'))
 setText('presence',a.unknown?tr(a.people+' counted','확인 '+a.people+'명',a.people+'人確認'):tr(a.people+(a.people===1?' person':' people'),a.people+'명',a.people+'人'))
 $('presenceLabel').classList.toggle('caution',!!a.unknown)
 const capacity=rooms.reduce((n,r)=>n+r.size,0)
 Array.from($('seatBar').children).forEach((p,i)=>{
  p.className=i<Math.round(a.people*16/capacity)?'filled':''
  p.style.background=a.unknown&&i===15?'repeating-linear-gradient(135deg,#965114 0 2px,#f8e5b3 2px 4px)':''
 })
 setText('airMax',ppm(a.peak))
 const curve=run.totals.slice(Math.max(0,t-90),t+1)
 const range=Math.max(1000,...curve.map(r=>r.peak))
 const line=curve.map((r,i)=>(i?'L':'M')+((91-curve.length+i)*100/90).toFixed(1)+' '+(17-15*(r.peak-420)/(range-420)).toFixed(2)).join('')
 $('airSpark').innerHTML='<path d="'+line+'" stroke="'+(a.peak>=920?'#b86824':'#127a75')+'" stroke-width="2" fill="none"/>'
}
