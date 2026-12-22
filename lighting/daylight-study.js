'use strict'

// Compare only occupied work hours. Each hourly sample represents one hour.
function daylightLedger(rooms, hours, reference, adjusted) {
 const rows = rooms.map(room => {
  const readings = hours.map(h => {
   const base = reference(room, h)
   const active = adjusted(room, h)
   if (![base, active].every(Number.isFinite) || base < 0 || active < 0)
    return null
   return {h, base, active, saved:base-active}
  })
  if (readings.includes(null) || !readings.length) return {room, readings, valid:false}
  const base = readings.reduce((s,r)=>s+r.base,0)
  const active = readings.reduce((s,r)=>s+r.active,0)
  const saved = base-active
  return {room, readings, valid:true, base, active, saved, rate:base>0?saved/base:null}
 })
 return rows
}

function daylightOrder(rows, floor, key) {
 return rows.filter(r=>r.valid && (floor<0 || r.room.f===floor) && r[key]!=null)
  .sort((a,b)=>b[key]-a[key] || a.room.id-b.room.id)
}

if (typeof module!=='undefined') module.exports={daylightLedger,daylightOrder}
if (typeof document!=='undefined') {
 window.daylightStudy=(()=>{
  const en=cameraLanguage().startsWith('en')
  const ja=cameraLanguage().startsWith('ja')
  const tr=(k,e,j)=>en?e:ja?j:k
  const title=tr('공간별 절감 지도','Daylight dimming map','空間別の節電マップ')
  const kwh=tr('절감량','Energy saved','削減量')
  const rate=tr('절감률','Reduction','削減率')
  const label=tr('공간','Room','空間')
  const clock=h=>String(h).padStart(2,'0')+':00'
  const fmt=(n,places=2)=>n.toLocaleString(ja?'ja-JP':en?'en-US':'ko-KR',{minimumFractionDigits:places,maximumFractionDigits:places})
  const entry=$('daylightOpen')
  entry.textContent=title
  entry.translate=false
  const panel=document.createElement('dialog')
  panel.id='daylightPanel'
  panel.translate=false
  panel.setAttribute('aria-labelledby','dlTitle')
  panel.innerHTML=`<header>
   <div><h2 id="dlTitle">${title}</h2><small id="dlBasis"></small></div>
   <button type="button" id="dlClose">${tr('닫기','Close','閉じる')} ×</button>
  </header>
  <div class="dlGrid">
   <div class="dlVisual">
    <div class="dlToolbar">
     <select id="dlFloor" aria-label="${tr('층 필터','Filter floor','階を絞り込む')}"><option value="-1">${tr('모든 층','All floors','全フロア')}</option></select>
     <select id="dlRoom" aria-label="${label}"></select>
    </div>
    <div id="dlStage"></div>
    <div class="dlScale"><span>0</span><i></i><span id="dlMax"></span><span>${tr('선택 공간','Selected','選択中')}</span></div>
   </div>
   <section class="dlResults">
    <div class="dlHeading"><b>${tr('어디부터 조절할까요?','Which rooms benefit most?','効果が大きい部屋は？')}</b>
     <select id="dlMetric" aria-label="${tr('정렬','Rank by','並び順')}"><option value="saved">${kwh}</option><option value="rate">${rate}</option></select>
    </div>
    <div id="dlRanks"></div>
    <div id="dlSelection" aria-live="polite"></div>
    <div id="dlChart"></div>
    <div class="dlHours"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
    <div id="dlHourValue"></div>
    <small id="dlNote"></small>
   </section>
  </div>`
  document.body.append(panel)
  const floor=$('dlFloor'),picker=$('dlRoom'),metric=$('dlMetric')
  names.forEach((n,i)=>floor.add(new Option(n,i)))
  let rows=[],ranked=[],selected=null,high=0,marker,resume=false
  const name=r=>names[r.room.f]+' · '+label+' '+r.room.id
  const value=r=>metric.value==='rate'?fmt(100*r.rate,1)+'%':fmt(r.saved)+' kWh'
  const ramp=n=>'hsl('+(177+17*n)+' 51% '+(93-59*n)+'%)'
  function inspectHour(h) {
   const reading=selected.readings.find(t=>t.h===h)
   for (const b of $('dlChart').children) b.setAttribute('aria-pressed',String(+b.dataset.h===h))
   $('dlHourValue').textContent=clock(h)+'　'+(reading?
    fmt(reading.base*1000,1)+' → '+fmt(reading.active*1000,1)+' Wh'+(reading.saved>0?'  (−'+fmt(reading.saved*1000,1)+' Wh)':''):tr('근무 외 · 비교 제외','Outside shift · excluded','勤務時間外・対象外'))
  }
  function chooseRow(row) {
   selected=row
   picker.value=row.room.id
   for(const b of $('dlRanks').children)b.setAttribute('aria-pressed',String(+b.dataset.id===row.room.id))
   const reduction=row.rate==null?'—':fmt(100*row.rate,1)+'%'
   const peak=row.readings.reduce((a,b)=>b.saved>a.saved?b:a)
   $('dlSelection').innerHTML=`<div><b>${name(row)}</b><strong>${fmt(row.saved)} kWh · ${reduction}</strong></div>
    <span>${tr('자연광 연동 전후','Without → with daylight','昼光制御の前後')}　${fmt(row.base)} → ${fmt(row.active)} kWh</span>`
   for(const b of $('dlChart').children){
    const t=row.readings.find(v=>v.h===+b.dataset.h)
    const height=t&&peak.saved>0?Math.max(0,100*t.saved/peak.saved):0
    b.style.setProperty('--bar',height+'%')
    b.classList.toggle('onShift',!!t)
    const description=clock(+b.dataset.h)+' · '+(t?kwh+' '+fmt(t.saved*1000,1)+' Wh':tr('근무 외','Off shift','勤務時間外'))
    b.title=description
    b.setAttribute('aria-label',description)
   }
   inspectHour(peak.saved>0?peak.h:row.readings[0].h)
   schedule()
  }
  function renderRanks(){
   ranked=daylightOrder(rows,+floor.value,metric.value)
   high=Math.max(0,ranked[0]?.[metric.value]||0)
   const total=ranked.reduce((acc,r)=>acc+r.saved,0)
   $('dlBasis').textContent=tr('모의 비교','Simulation','シミュレーション')+' · '+
    ranked.length+tr('개 공간',' rooms','室')+' · '+kwh+' '+fmt(total)+' kWh'
   $('dlMax').textContent=ranked.length?value(ranked[0]):'—'
   picker.replaceChildren(...ranked.map(r=>new Option(name(r),r.room.id)))
   $('dlRanks').replaceChildren()
   for(const [i,r] of ranked.slice(0,3).entries()){
    const b=document.createElement('button')
    b.dataset.id=r.room.id
    b.innerHTML=`<span>${i+1}</span><b>${name(r)}</b><strong>${value(r)}</strong><i></i>`
    b.style.setProperty('--bar',(high?Math.max(0,r[metric.value])/high*100:0)+'%')
    b.onclick=()=>chooseRow(r)
    $('dlRanks').append(b)
   }
   if(ranked.length)chooseRow(ranked[0])
   else {
    selected=null
    $('dlSelection').textContent=tr('비교 가능한 기록 없음','No comparable hours','比較できる記録なし')
    $('dlHourValue').textContent=''
    schedule()
   }
   $('dlChart').hidden=!ranked.length
  }
  for(let h=0;h<24;h++){
   const b=document.createElement('button')
   b.dataset.h=h
   b.onclick=()=>inspectHour(h)
   b.onpointerenter=e=>{if(e.pointerType==='mouse')inspectHour(h)}
   b.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault()
    const next=(h+(e.key==='ArrowLeft'?23:1))%24
    inspectHour(next)
    $('dlChart').children[next].focus({preventScroll:true})
   }
   $('dlChart').append(b)
  }
  const chart=$('dlChart')
  function scrub(e) {
   if(e.pointerType==='mouse'||!e.isPrimary||!selected)return
   const bounds=chart.getBoundingClientRect()
   const slot=Math.floor((e.clientX-bounds.left)*24/bounds.width)
   inspectHour(Math.min(23,Math.max(0,slot)))
  }
  chart.addEventListener('pointerdown',scrub)
  chart.addEventListener('pointermove',scrub)
  function pick(id){
   const r=ranked.find(v=>v.room.id===id)
   if(r)chooseRow(r)
  }
  picker.onchange=()=>pick(+picker.value)
  floor.onchange=metric.onchange=renderRanks
  function open(){
   if(drill||panel.open)return
   resume=$('cycle').checked
   stop()
   const hours=range24.filter(duty)
   const kWh=(r,h,day)=>frac(r)*avg(outputAt(r,h,day,false,'on'))/100
   rows=daylightLedger(all,hours,(r,h)=>kWh(r,h,false),(r,h)=>kWh(r,h,true))
   const shift=$('shift').selectedOptions[0].text
   const sky=$('sky').selectedOptions[0].text
   $('dlNote').textContent=shift+' · '+sky+' · '+tr(
    '근무 중 전실 재실 가정. 수동 설정·센서값 제외. 막대를 눌러 시간별 차이를 보세요.',
    'All rooms occupied. No manual or sensor inputs. Tap a bar for hourly use.',
    '勤務中は全室在室と仮定。手動設定とセンサー値は除外。棒を押すと時間ごとの違いを確認できます。')
   floor.value='-1';metric.value='saved'
   marker=document.createComment('')
   const stage=cv.closest('.stage')
   stage.before(marker);$('dlStage').append(stage)
   panel.showModal()
   camera.enable(true)
   renderRanks()
  }
  function close(){
   if(!panel.open)return
   if(location.hash==='#daylight')history.replaceState(history.state,'',location.pathname+location.search)
   marker.replaceWith(cv.closest('.stage'))
   panel.close()
   selected=null
   camera.enable(view!=='plan')
   schedule()
   entry.focus({preventScroll:true})
   if(resume&&!drill)$('cycle').click()
  }
  entry.onclick=open
  const fromLink=()=>{if(location.hash==='#daylight'&&!$('tourDesk').open)open()}
  window.addEventListener('load',fromLink,{once:true})
  window.addEventListener('hashchange',fromLink)
  $('dlClose').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  return {get room(){return selected?.room},pick,
   color(id){
    const row=ranked.find(v=>v.room.id===id)
    return row?ramp(high?Math.max(0,row[metric.value]/high):0):'#bdc8ce'
   },
   caption:()=>names[selected.room.f]+' · '+selected.room.id+'   '+value(selected)
  }
 })()
}
