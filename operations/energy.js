'use strict'
let previousRun,previousReport,previousKey='',inspectHour=null
function consumption(){
 const ref=$('baseType').value
 const h=$('heatingCOP'),c=$('coolingCOP')
 const heat=h.validity.valid?+h.value:3,cool=c.validity.valid?+c.value:3.5
 const key=[ref,heat,cool].join('/')
 if(previousRun!==run||key!==previousKey){
  previousReport=energyLedger(run,ref,heat,cool)
  previousRun=run;previousKey=key
 }
 return previousReport
}
function showEnergy(){
 const result=consumption(),{daily,hours,peakHour}=result
 const {active,reference}=daily
 const names=[tr('Lighting','조명','照明'),tr('Heating','난방','暖房'),tr('Cooling','냉방','冷房')]
 const keys=['lights','heat','cool']
 const change=n=>Math.abs(n)<.005?'0.00':(n>0?'＋':'−')+Math.abs(n).toFixed(2)
 const saved=reference.total-active.total
 const checked=i=>'<span class="dot '+keys[i]+'"></span>'+names[i]
 const heading=tr('Lighting, heating and cooling','조명·냉난방 전력량','照明・空調の消費電力量')
 const percent=Math.abs(saved)/reference.total*100
 const effect=Math.abs(saved)<.005?tr('No change','변화 없음','変化なし'):percent.toFixed(1)+'% '+(saved>0?tr('less','감소','削減'):tr('more','증가','増加'))
 const parts=keys.map((k,i)=>'<div><small>'+checked(i)+'</small><b>'+active[k].toFixed(2)+'</b><span>'+change(active[k]-reference[k])+'</span></div>').join('')
 const max=Math.max(...hours.flatMap(h=>[h.active.total,h.reference.total]),.01)
 const bars=hours.map(({active:a,reference:b},i)=>{
  const label=clock(i*60)+' · '+a.total.toFixed(2)+' kWh'
  return '<button aria-label="'+label+'" title="'+label+'"><span class="tower">'+keys.map(k=>'<i class="'+k+'" style="height:'+a[k]/max*96+'%"></i>').join('')+'<u style="bottom:'+b.total/max*96+'%"></u></span>'+clock(i*60).slice(0,2)+'</button>'
 }).join('')
 const ref=$('baseType').selectedOptions[0].textContent
 const peak=hours[peakHour]
 const comparison=tr('Change vs. baseline','기준 대비 증감','基準との差')
 $('balance').innerHTML='<div class="sums"><h2>'+heading+'</h2><small>08:00 – 19:00 · '+tr('24 rooms','24개 공간','24室')+'</small><div class="daily"><b>'+active.total.toFixed(2)+' kWh</b><span>'+effect+'</span></div><p>'+ref+' · '+reference.total.toFixed(2)+' kWh</p><div id="breakdown">'+parts+'</div><small>'+comparison+' · kWh</small></div>'+
 '<div class="load"><div class="energyHead"><b>'+tr('Hourly use','시간별 사용량','時間帯別使用量')+' · kWh</b><small>━ '+ref+'</small></div><div id="hours">'+bars+'</div><div class="energyHead"><small>'+tr('Select an hour','시간을 선택하세요','時間帯を選択')+'</small><button id="topHour">'+tr('Peak','최대 전력','最大電力')+' '+clock(peak.minute)+' · '+(peak.peak/1000).toFixed(2)+' kW</button></div><div id="period" aria-live="polite"></div></div>'
 function inspect(i){
  inspectHour=i
  activeHour(i)
  const h=hours[i],a=h.active
  const breakdown=keys.map((k,j)=>'<span>'+checked(j)+' '+a[k].toFixed(2)+'</span>').join(' ')
  $('period').innerHTML='<b>'+clock(i*60)+' – '+clock((i+1)*60)+'　'+a.total.toFixed(2)+' kWh</b><div>'+breakdown+'</div><small>'+ref+' '+h.reference.total.toFixed(2)+' kWh · '+comparison+' '+change(a.total-h.reference.total)+' kWh</small><button id="tracePeak">'+tr('Largest load at ','최대 부하 공간 보기 · ','最大負荷の部屋を見る · ')+clock(h.minute)+' · R'+h.room+' →</button>'
  updateDifference(i)
  $('tracePeak').onclick=()=>{
   layer=4;t=h.minute;choose(h.room);mode(0);map.focus();setText('zoom','−');render()
   $('map').scrollIntoView({block:'center'})
   $('zoom').focus({preventScroll:true})
  }
 }
 function activeHour(i){[...$('hours').children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j))}
 Array.from($('hours').children).forEach((b,i)=>b.onclick=()=>inspect(i))
 $('topHour').onclick=()=>inspect(peakHour)
 $('hours').translate=false
 const updateDifference=differenceView(result,keys,names)
 inspect(inspectHour??Math.min(10,Math.floor(t/60)))
}
function energyDesk(s){
 const {daily,heating,cooling}=consumption()
 const power=electric(s.watts,s.hvac,heating,cooling)
 const names=tr('Room electricity','선택 공간 소비전력','選択した部屋の消費電力')
 const heat=s.hvac>0?tr('Heating','난방','暖房'):s.hvac<0?tr('Cooling','냉방','冷房'):tr('HVAC','냉난방','空調')
 const split=tr('Lighting','조명','照明')+' '+Math.round(power.lights)+' W　'+heat+' '+Math.round(power.heat+power.cool)+' W'
 setText('roomElectric',names+' · '+Math.round(power.total)+' W')
 setText('wattsSplit',split)
 setText('delta',tr('24 rooms · daily electricity','24개 공간 하루 전력량','24室の1日の電力量')+'　'+daily.active.total.toFixed(2)+' kWh →')
}

// Rank unrounded kWh differences, ignoring floating-point noise.
function hourlyDifferences(hours){
 if(hours.length!==11)throw RangeError('Expected eleven complete hours')
 const keys=['lights','heat','cool']
 const clean=n=>Math.abs(n)<1e-9?0:n
 const rows=Array.from(hours,(h,i)=>{
  const delta={}
  for(const k of [...keys,'total']){
   const a=h?.active?.[k],b=h?.reference?.[k]
   if(!Number.isFinite(a)||!Number.isFinite(b))throw RangeError('Incomplete energy pair')
   delta[k]=clean(a-b)
  }
  const up=keys.reduce((v,k)=>v+Math.max(0,delta[k]),0)
  const down=keys.reduce((v,k)=>v+Math.max(0,-delta[k]),0)
  return {i,delta,up,down}
 })
 function extreme(key,sign){
  const best=Math.max(0,...rows.map(r=>r.delta[key]*sign))
  if(!best)return []
  return rows.filter(r=>r.delta[key]*sign>0&&!clean(r.delta[key]*sign-best))
 }
 return {rows,extreme,max:Math.max(1e-9,...rows.flatMap(r=>[r.up,r.down]))}
}

function differenceSource(history,row,key,full,heating,cooling){
 const direction=Math.sign(row.delta[key])
 if(!direction)return null
 const component=key==='total'?['lights','heat','cool'].reduce((a,b)=>
  direction*row.delta[b]>direction*row.delta[a]?b:a):key
 let best=null,missing=0
 for(let minute=row.i*60;minute<(row.i+1)*60;minute++){
  for(const [id,series] of history){
   const r=series[minute]
   if(r.lost||r.people==null)missing++
   const now=electric(r.watts,r.hvac,heating,cooling)[component]
   const base=electric(full?r.allWatts:r.bookedWatts,full?r.allHVAC:r.bookedHVAC,heating,cooling)[component]
   const score=(now-base)*direction
   if(score>0&&(!best||score>best.score+1e-8))best={id,minute,component,score,now,base}
  }
 }
 return best&&{...best,missing}
}

function differenceView(report,keys,names){
 const {rows,extreme,max}=hourlyDifferences(report.hours)
 const namesByKey={total:tr('Net','순합계','差引'),...Object.fromEntries(keys.map((k,i)=>[k,names[i]]))}
 const fmt=v=>v===0?'0':(v>0?'+':'−')+(Math.abs(v)<.001?Math.abs(v).toExponential(1):Math.abs(v).toFixed(3))
 const span=i=>clock(i*60)+'–'+clock((i+1)*60)
 const minus=tr('Most saved','최대 절감','最大削減'),plus=tr('Most added','최대 증가','最大増加')
 const full=$('baseType').value==='full'
 const source=(row,k)=>differenceSource(run.history,row,k,full,report.heating,report.cooling)
 const jump=(row,k)=>{
  const hit=source(row,k)
  if(!hit)return
  inspectHour=row.i
  layer=hit.component==='lights'?1:4
  t=hit.minute
  choose(hit.id);mode(0);map.focus();setText('zoom','−');render()
  $('map').scrollIntoView({block:'center'})
  $('zoom').focus({preventScroll:true})
 }
 const rank=document.createElement('section')
 rank.className='hourRank'
 rank.translate=false
 rank.innerHTML='<h3>'+tr('Hourly differences','시간별 증감','時間帯別の増減')+' · kWh</h3><small>'+tr('Simulated · selected − baseline · 08:00–19:00 local','모의 · 선택안 − 기준안 · 현지 08:00–19:00','模擬 · 選択案 − 基準案 · 現地08:00–19:00')+'</small>'
 const table=document.createElement('div')
 table.className='rankGrid'
 table.innerHTML='<span></span><b>'+minus+'</b><b>'+plus+'</b>'
 for(const k of ['total',...keys]){
  const title=document.createElement('b')
  title.textContent=namesByKey[k]
  table.append(title)
  for(const sign of [-1,1]){
   const ties=extreme(k,sign)
   if(!ties.length){
    const blank=document.createElement('span')
    blank.textContent='—'
    table.append(blank)
    continue
   }
   const b=document.createElement('button')
   b.type='button'
   b.className=sign>0?'moreUse':'lessUse'
   b.innerHTML='<strong>'+fmt(ties[0].delta[k])+'</strong><small>'+ties.map(r=>clock(r.i*60)).join(' · ')+' ↗</small>'
   b.setAttribute('aria-label',[namesByKey[k],sign>0?plus:minus,fmt(ties[0].delta[k])+' kWh',ties.map(r=>span(r.i)).join(', '),tr('Open first on floor','첫 구간 층 보기','最初の区間をフロアで確認')].join(' · '))
   b.onclick=()=>jump(ties[0],k)
   table.append(b)
  }
 }
 rank.append(table)
 const offset=rows.filter(r=>r.up&&r.down).sort((a,b)=>Math.min(b.up,b.down)-Math.min(a.up,a.down)||a.i-b.i)[0]
 if(offset){
  const summary=document.createElement('p')
  summary.className='offsetSummary'
  const lead=document.createElement('b')
  lead.textContent=tr('Largest offset','상쇄량 최대','相殺量が最大')+' · '+span(offset.i)
  summary.append(lead,document.createElement('br'))
  const items=keys.filter(k=>offset.delta[k]).map(k=>namesByKey[k]+' '+fmt(offset.delta[k]))
  summary.append(items.join(' · ')+' → '+namesByKey.total+' '+fmt(offset.delta.total)+' kWh')
  rank.append(summary)
 }
 const note=document.createElement('small')
 note.textContent=tr('Start times. Ties open the first hour. A dash means no change in that direction. Opens the largest same-direction room difference in W for the leading component.','시작 시각 기준 · 동률은 첫 구간으로 이동합니다. — 는 해당 방향의 변화 없음입니다. 주된 항목의 같은 방향 전력차(W)가 가장 큰 방과 시각을 엽니다.','開始時刻を表示。同率は最初の区間に移動。— は該当方向の変化なし。主な項目で同方向の電力差（W）が最大の部屋と時刻を開きます。')
 const link=document.createElement('a')
 link.href='../lighting/twin.html?lang='+lang+'#energy'
 link.textContent=tr('Compare lighting and HVAC in 115 rooms →','115개 공간의 조명·냉난방 비교 →','115室の照明と空調を比較 →')
 rank.append(note,link)
 $('balance').querySelector('.sums').append(rank)
 const caption=document.createElement('small')
 caption.translate=false
 caption.className='diffCaption'
 caption.textContent=tr('Selected − baseline · ↑ added / ↓ saved · kWh','선택안 − 기준안 · ↑ 증가 / ↓ 절감 · kWh','選択案 − 基準案 · ↑ 増加 / ↓ 削減 · kWh')
 $('hours').after(caption)
 rows.forEach(row=>{
  const b=$('hours').children[row.i]
  const strip=document.createElement('span')
  strip.className='splitDelta'
  strip.setAttribute('aria-hidden','true')
  strip.innerHTML=[1,-1].map(sign=>'<span>'+keys.map(k=>'<i class="'+k+'" style="height:'+100*Math.max(0,row.delta[k]*sign)/max+'%"></i>').join('')+'</span>').join('')
  b.querySelector('.tower').after(strip)
  b.title+=' · '+keys.map(k=>namesByKey[k]+' '+fmt(row.delta[k])).join(' / ')+' kWh'
  b.setAttribute('aria-label',b.title)
 })
 return i=>{
  const row=rows[i],delta=row.delta
  const k=delta.total?'total':keys.find(k=>delta[k])
  const hit=k&&source(row,k)
  const detail=document.createElement('section')
  detail.translate=false
  detail.className='deltaReason'
  const offset=row.up&&row.down
  const verdict=offset?tr('Offsetting changes','항목 간 상쇄','項目間で相殺'):!k?tr('No change','변화 없음','変化なし'):namesByKey.total
  detail.innerHTML='<b>'+verdict+' · '+fmt(delta.total)+' kWh</b><p>'+keys.map(k=>namesByKey[k]+' '+fmt(delta[k])).join(' · ')+' kWh</p>'
  let missing=hit?.missing
  if(missing==null){
   missing=0
   for(const states of run.history.values())missing+=states.slice(i*60,(i+1)*60).filter(s=>s.lost||s.people==null).length
  }
  if(missing)detail.innerHTML+='<p>'+tr('Occupancy unavailable · ','재실 신호 누락 · ','在室信号欠測 · ')+missing+tr(' room-min · fallback included','실·분 · 대체 제어 포함','室・分 · 代替制御を含む')+'</p>'
  if(hit){
   const r=run.history.get(hit.id)[hit.minute]
   const why=hit.component!=='lights'?tr('HVAC response to lighting heat','조명 발열에 따른 냉난방 변화','照明発熱による空調の変化'):
    r.lost?tr('Signal lost · full output','신호 누락 · 전출력','信号欠測 · 全出力'):
    r.returned?tr('Booking released','예약 해제','予約解除'):
    r.output===100?tr('Full output','전출력','全出力'):
    !r.people?tr('Vacant room control','빈방 제어','空室制御'):tr('Occupied dimming','재실 조광','在室時調光')
   const btn=document.createElement('button')
   btn.textContent=namesByKey[hit.component]+' · '+why+' · '+clock(hit.minute)+' R'+hit.id+' · '+hit.base.toFixed(1)+' → '+hit.now.toFixed(1)+' W ↗'
   btn.onclick=()=>jump(row,k)
   detail.append(btn)
  }
  $('period').append(detail)
 }
}
