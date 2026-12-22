'use strict'
let traces
function setupMonitor(){
 setText('timeLabel',tr('Simulation time','모의 운영 시각','シミュレーション時刻'))
 label('speed',tr('Playback speed','재생 속도','再生速度'))
 const groups=[tr('Lights','조명','照明'),tr('Heating','난방','暖房'),tr('Cooling','냉방','冷房')]
 $('powerKey').innerHTML=groups.map((v,i)=>'<span><i class="dot '+['lights','heat','cool'][i]+'"></i>'+v+' <b id="usage'+i+'"></b></span>').join('')
 setText('powerLabel',tr('24 rooms','24실 전력','24室の電力'))
 setText('airLabel',tr('Max CO₂','최고 CO₂','最大CO₂'))
 ;[1,2,6].forEach((n,i)=>$('speed').options[i].textContent=tr(n+' min / step',n+'분씩',n+'分ずつ'))
 $('seatBar').innerHTML='<i></i>'.repeat(16)
 $('play').setAttribute('aria-controls','time')
}
function playState(){
 $('play').setAttribute('aria-pressed',String(!!handle))
 setText('pace',handle?tr('Playing','재생 중','再生中'):t===660?tr('Ended','재생 완료','終了'):tr('Paused','일시정지','一時停止'))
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
 const max=Math.max(1,...traces.map(row=>row.reduce((x,y)=>x+y)))
 const cumulative=traces.map(()=>0)
 $('spark').innerHTML=['#d8a122','#d86842','#3384ba'].map((color,k)=>{
  const coord=(v,i)=>i+','+(39-37*v/max).toFixed(1)
  const bottom=cumulative.map(coord).reverse()
  const top=traces.map((v,i)=>coord(cumulative[i]+=v[k],i))
  return '<polygon fill="'+color+'" points="'+top.concat(bottom).join(' ')+'"/>'
 }).join('')+'<rect id="future" fill="#fff" opacity=".55" y="0" height="40"/><path id="cursor" stroke="#0d283a" stroke-width="2"/>'
}
function updateMonitor(a){
 const values=traces[t],sum=values.reduce((x,y)=>x+y)
 const first=100*values[0]/(sum||1),second=first+100*values[1]/(sum||1)
 $('ring').style.background=sum?'conic-gradient(#d8a122 '+first+'%,#d86842 0 '+second+'%,#3384ba 0)':'#cdd9de'
 setText('power',(sum/1000).toFixed(2)+' kW')
 values.forEach((n,i)=>setText('usage'+i,(n/1000).toFixed(2)))
 $('future').setAttribute('x',t);$('future').setAttribute('width',660-t)
 $('cursor').setAttribute('d','M'+t+' 0v40')
 const hours=8+Math.floor(t/60)
 const period=hours>=12?tr('PM','오후','午後'):tr('AM','오전','午前')
 setText('periodName',period)
 setText('at',String(hours%12||12).padStart(2,'0')+clock(t).slice(2))
 time.setAttribute('aria-valuetext',period+' '+$('at').textContent)
 playState()
 setText('presenceLabel',a.unknown?tr(a.unknown+' room offline',a.unknown+'실 미확인',a.unknown+'室不明'):tr('Occupancy','재실 인원','在室人数'))
 setText('presence',a.unknown?tr(a.people+' counted','확인 '+a.people+'명',a.people+'人確認'):tr(a.people+(a.people===1?' person':' people'),a.people+'명',a.people+'人'))
 $('presenceLabel').style.color=a.unknown?'#a04814':''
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
