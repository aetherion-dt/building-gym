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
// Both cases share the same local hour, solar exposure, shift and heat load.
function studyInputs(rooms,conditions,load){
 const ordered=conditions.hours
 return rooms.map(room=>{
  const records=ordered.map(({h,temp,on})=>{
   const light=conditions.light(room,h)
   const active=on?light.map(conditions.output):light.map(()=>0)
   const base=active.map(()=>on?conditions.output(0):0)
   const watts=values=>values.reduce((a,b)=>a+b,0)*.3
   const solar=Math.min(.7,light.reduce((v,l)=>v+l,0)/light.length/1000)
   return {h,temp,on,people:on?Math.max(1,Math.round(room.area/12)):0,solar,base:watts(base),active:watts(active),light,before:base,after:active}
  })
  const ledger=load({area:room.area,hours:records})
  const saved=ledger.base.lights-ledger.active.lights
  const readings=ledger.hours.filter(r=>records.find(s=>s.h===r.h).on).map(r=>({
   h:r.h,base:r.base.lights,active:r.active.lights,saved:r.base.lights-r.active.lights
  }))
  return {room,records,ledger,readings,base:ledger.base.lights,active:ledger.active.lights,saved,
   valid:true,rate:ledger.base.lights?saved/ledger.base.lights:null}
 })
}
function combinedLoad(rows,hour=null){
 const result={}
 for(const key of ['lights','heat','cool','total']){
  let base=0,active=0
  for(const row of rows){
   const ledger=hour==null?row.ledger:row.ledger.hours.find(v=>v.h===hour)
   base+=ledger.base[key];active+=ledger.active[key]
  }
  result[key]={base,active,saved:base-active}
 }
 return result
}
// Each sample covers exactly one hour. Its kWh is numerically equal to
// mean kW in that hour. Aggregate concurrent loads before finding peaks.
function offsetHours(series){
 // Lighting is stored as savings and HVAC as added load.
 const reversed=r=>r.lightWh*(r.hvacWh-r.lightWh)>0&&Math.abs(r.hvacWh-r.lightWh)>=.05
 return series.filter(r=>r.lightWh*r.hvacWh>0&&Math.min(Math.abs(r.lightWh),Math.abs(r.hvacWh))>=.05)
  .sort((a,b)=>Number(reversed(b))-Number(reversed(a))||Math.abs(b.hvacWh)-Math.abs(a.hvacWh))
}
function largestChange(series){
 return series.reduce((best,r)=>Math.abs(r.saved)*1000>=.05&&(!best||Math.abs(r.saved)>Math.abs(best.saved))?r:best,null)
}
function coincidentPeaks(series){
 if(series.length!==24||new Set(series.map(r=>r.h)).size!==24)throw RangeError('Expected a complete day')
 const result={base:null,active:null}
 for(const row of series){
  if(!Number.isInteger(row.h)||row.h<0||row.h>23)throw RangeError('Invalid hour')
  for(const key of ['base','active']){
   if(!Number.isFinite(row[key])||row[key]<0)throw RangeError('Invalid power')
   if(!result[key]||row[key]>result[key].kw)result[key]={kw:row[key],h:row.h}
  }
 }
 result.saved=result.base.kw-result.active.kw
 return result
}
if(typeof module!=='undefined')Object.assign(module.exports,{studyInputs,combinedLoad,coincidentPeaks,offsetHours,largestChange})
// Keep a fixed fixture when stepping through the day, including zero daylight.
function daylightProbe(lux,point){
 if(Number.isInteger(point)&&point>=0&&point<lux.length)return point
 const compare=point==='min'?(a,b)=>a<b:(a,b)=>a>b
 return lux.reduce((pick,v,i)=>compare(v,lux[pick])?i:pick,0)
}
if(typeof module!=='undefined')module.exports.daylightProbe=daylightProbe
if(typeof document!=='undefined'){
 window.daylightStudy=(()=>{
  const lang=cameraLanguage().split('-')[0]
  const tr=(k,e,j)=>lang==='en'?e:lang==='ja'?j:k
  const title=tr('공간별 절감 지도','Daylight dimming map','空間別の節電マップ')
  const kwh=tr('절감량','Energy saved','削減量')
  const rate=tr('절감률','Reduction','削減率')
  const label=tr('공간','Room','空間')
  const lights=tr('조명','Lighting','照明')
  const hvac=tr('냉난방 포함','With HVAC','空調込み')
  const clock=h=>String(h).padStart(2,'0')+':00'
  const fmt=(n,places=2)=>n.toLocaleString(lang,{minimumFractionDigits:places,maximumFractionDigits:places})
  const entry=$('daylightOpen')
  entry.textContent=title
  entry.translate=false
  const panel=document.createElement('dialog')
  panel.id='daylightPanel';panel.translate=false;panel.lang=lang
  panel.setAttribute('aria-labelledby','dlTitle')
  panel.innerHTML=`<header>
    <div><h2 id="dlTitle">${title}</h2><small id="dlBasis"></small></div>
    <button type="button" id="dlClose">${tr('닫기','Close','閉じる')} ×</button>
   </header>
   <div class="dlGrid">
    <div class="dlVisual">
     <div class="dlToolbar">
      <select id="dlFloor" aria-label="${tr('층 필터','Filter floor','階を絞り込む')}"><option value="-1">${tr('모든 층','All','全階')}</option></select>
      <select id="dlRoom" aria-label="${label}"></select>
      <select id="dlMode" aria-label="${tr('표시 방식','View','表示')}">
       <option value="room">${tr('3D 조명','3D lights','3D照明')}</option>
       <option value="floor">${tr('층 전체 조명','Floor lights','フロア照明')}</option>
       <option value="savings">${tr('층별 절감 지도','Savings map','節電マップ')}</option>
      </select>
     </div>
     <div id="dlStage">
      <div id="dlLuxKey" hidden><span>0</span><i></i><span>500+ lx</span></div>
     </div>
     <div id="dlInfo">
      <div id="dlLamps">
       <button id="dlSun" type="button" aria-pressed="false"></button>
       <span id="dlStatus"></span>
       <button id="dlCompare" aria-pressed="true"></button>
       <div id="dlEnds" hidden>
        <button id="dlLow" type="button"></button><button id="dlHigh" type="button"></button>
       </div>
      </div>
      <div class="dlScale" hidden><span>0</span><i></i><span id="dlMax"></span><span>${tr('선택 공간','Selected','選択中')}</span></div>
     </div>
    </div>
    <section class="dlResults">
     <div class="dlTabs">
      <button id="dlLight" aria-pressed="true">${lights}</button>
      <button id="dlHVAC" aria-pressed="false">${hvac}</button>
      <button id="dlPeak" aria-pressed="false"></button>
     </div>
     <div id="dlLightPanel">
      <div class="dlHeading"><b>${tr('어디부터 조절할까요?','Highest potential','節電効果が高い部屋')}</b>
       <select id="dlMetric" aria-label="${tr('정렬','Rank by','並び順')}"><option value="saved">${kwh}</option><option value="rate">${rate}</option></select>
      </div>
      <div id="dlRanks"></div>
      <div id="dlSelection"></div>
     </div>
     <div id="dlNet" hidden>
      <div class="dlPair">
       <select id="dlScope" aria-label="${tr('비교 범위','Coverage','集計範囲')}">
        <option value="all">${tr('건물 전체','Building','建物全体')}</option>
        <option value="floor">${tr('선택 층','This floor','選択階')}</option>
        <option value="room">${tr('선택 공간','This room','選択室')}</option>
       </select>
       <select id="dlClimate" aria-label="${tr('외기 조건','Outdoor temperature','外気温')}">
        <option value="auto"></option>
        <option value="cold">${tr('추운 날','Cold day','寒い日')}</option>
        <option value="warm">${tr('더운 날','Hot day','暑い日')}</option>
       </select>
      </div>
      <div id="dlBalance"></div>
      <div id="dlAmounts"></div>
      <div id="dlPeaks" hidden><button id="dlBeforePeak"></button><button id="dlAfterPeak"></button></div>
      <div id="dlExplain"></div>
      <div id="dlOffsetRow" hidden><button id="dlOffset" type="button"></button><span id="dlSplit"></span></div>
     </div>
     <div class="dlTime"><button type="button" id="dlPlay"></button><strong id="dlHourValue"></strong></div>
     <div id="dlChart"></div>
     <div class="dlHours"></div>
     <small id="dlNote"></small>
    </section>
   </div>`
  document.body.append(panel)
  const floor=$('dlFloor'),picker=$('dlRoom'),metric=$('dlMetric'),kind=$('dlMode'),climate=$('dlClimate'),scope=$('dlScope')
  const chart=$('dlChart'),play=$('dlPlay')
  $('dlPeak').textContent=tr('최대 전력','Peak kW','最大電力')
  let peakMode=false
  const name=r=>names[r.room.f]+' · '+label+' '+r.room.id
  const value=r=>metric.value==='rate'?fmt(100*r.rate,1)+'%':fmt(r.saved)+' kWh'
  const ramp=n=>'hsl('+(177+17*n)+' 51% '+(93-59*n)+'%)'
  names.forEach((n,i)=>floor.add(new Option(n,i)))
  let rows=[],byID=new Map(),ranked=[],selected=null,high=0,marker,resume=false,dim=true,net=false
  let matches=[],largest,lastOffset,hour=11,probe=-1,viewHits,timer,series=[],hours=[],forcing,dayLabel
  const byHour=(row,h)=>row.records.find(s=>s.h===h)
  const output=r=>{
   const data=byHour(byID.get(r.id),hour)
   return dim?data.after:data.before
  }
  const signal=()=>kind.value!=='savings'
  const visibleName=()=>scope.value==='all'?tr('건물','Building','建物'):scope.value==='room'?name(selected):names[selected.room.f]
  let field=false,point='max'
  const sunButton=$('dlSun'),ends=$('dlEnds')
  const currentProbe=()=>daylightProbe(byHour(selected,hour).light,point)
  function changeField(on){
   field=on;probe=-1;point='max';viewHits=null
   sunButton.setAttribute('aria-pressed',String(on))
   $('dlLuxKey').hidden=ends.hidden=!on
   $('dlCompare').hidden=on
   panel.classList.toggle('luxView',on)
   sunButton.textContent=on?tr('조명 보기','Lights','照明へ'):tr('자연광 보기','Daylight','昼光を見る')
  }
  sunButton.onclick=()=>{
   changeField(!field)
   if(field)dim=true
   refresh()
  }
  for(const [id,which,caption] of [['dlLow','min',tr('최소','Min','最小')],['dlHigh','max',tr('최대','Max','最大')]]){
   $(id).textContent=caption
   $(id).onclick=()=>{point=which;sceneStatus();schedule()}
  }
  function stepFixture(e){
   if(!field||!selected||!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault()
   const n=selected.room.pts.length
   point=(currentProbe()+(e.key==='ArrowLeft'?n-1:1))%n
   sceneStatus();schedule()
  }
  sunButton.addEventListener('keydown',stepFixture)
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  let cursorKey='',changed=0
  function showSample(ctx,width,height){
   const i=currentProbe(),hit=viewHits.targets.find(v=>v.i===i)
   if(!hit||height<125)return
   const {a:x,b:y}=hit
   if(x<0||x>width||y<0||y>height)return
   const token=[selected.room.id,hour,i].join('/')
   if(cursorKey!==token){cursorKey=token;changed=performance.now()}
   const ease=Math.min(1,(performance.now()-changed)/420)
   ctx.save()
   if(!still.matches&&ease<1){
    ctx.strokeStyle='rgba(255,255,255,'+(1-ease)+')'
    ctx.lineWidth=2
    ctx.beginPath();ctx.arc(x,y,7+22*ease,0,Math.PI*2);ctx.stroke()
    schedule()
   }
   const lux=byHour(selected,hour).light[i]
   const text=fmt(lux,0)+' lx → '+output(selected.room)[i]+'%'
   ctx.font='bold '+(width<500?'11':'13')+'px system-ui'
   const w=ctx.measureText(text).width+18
   const px=Math.max(w/2+4,Math.min(width-w/2-4,x))
   const py=y>height*.55?(y>height-40?y-42:Math.min(height-16,y+42)):(y<40?y+42:Math.max(16,y-42))
   const ty=py<36&&px<w/2+150?y+40:py
   ctx.lineWidth=1.6;ctx.strokeStyle='#fff'
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(px,ty);ctx.stroke()
   ctx.fillStyle='#112d44'
   ctx.beginPath();ctx.roundRect(px-w/2,ty-12,w,24,7);ctx.fill();ctx.stroke()
   ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff'
   ctx.fillText(text,px,ty)
   ctx.restore()
  }
  function draw(context,width,height){
   if(!signal())return false
   const room=selected.room
   viewHits=window.drawLuminaireView(context,width,height,camera.read(),levels[room.f],room,kind.value,output,
    field?currentProbe():probe,document.documentElement.dataset.theme==='dark',field?byHour(selected,hour).light:null)
   if(field)showSample(context,width,height)
   return true
  }
  function inspect(x,y){
   if(!signal())return false
   if(!viewHits)return true
   const near=viewHits.targets.map(t=>({...t,d:Math.min(Math.hypot(t.u-x,t.v-y),Math.hypot(t.a-x,t.b-y)+4)})).sort((a,b)=>a.d-b.d)[0]
   if(field){
    if(near&&near.d<24){point=near.i;sceneStatus();schedule()}
    return true
   }
   if(near&&near.d<14){
    if(near.id!==selected.room.id)chooseRow(byID.get(near.id),true)
    probe=probe===near.i?-1:near.i
   }else{
    const region=viewHits.regions.find(v=>g.isPointInPath(v.shape,x*cv.width/w,y*cv.height/h))
    if(region&&region.id!==selected.room.id)chooseRow(byID.get(region.id),true)
    probe=-1
   }
   sceneStatus();schedule()
   return true
  }
  function sceneStatus(){
   if(field)dim=true
   if(peakMode)for(const b of $('dlPeaks').children)b.setAttribute('aria-pressed',String(+b.dataset.h===hour&&dim===(b.id==='dlAfterPeak')))
   const r=selected.room,data=byHour(selected,hour),vals=output(r)
   const count=vals.filter(x=>x>0).length
   const sample=field?currentProbe():-1
   const status=field?'#'+(sample+1)+' · '+fmt(data.light[sample],0)+' lx · '+vals[sample]+'%':($('dlMode').value==='floor'?'R'+r.id+' · ':'')+(probe>=0?
     '#'+(probe+1)+' · '+vals[probe]+'% · '+fmt(vals[probe]*.3,1)+' W · '+data.light[probe]+' lx':
     count+'/'+vals.length+tr('개 켜짐',' on','灯点灯')+' · '+fmt((dim?data.active:data.base)/1000,3)+' kW')
   if(field){
    $('dlLow').setAttribute('aria-pressed',String(point==='min'))
    $('dlHigh').setAttribute('aria-pressed',String(point==='max'))
    sunButton.setAttribute('aria-label',tr('좌우 방향키로 조명을 선택하세요','Show lights. Arrow keys select a point','照明へ。左右キーで測点を選択'))
   }else sunButton.removeAttribute('aria-label')
   sunButton.hidden=kind.value!=='room'
   $('dlStatus').textContent=status
   $('dlCompare').textContent=dim?tr('밝기 조절 후','Dimmed','調光後'):tr('조절 전','Baseline','調光前')
   $('dlCompare').setAttribute('aria-pressed',String(dim))
   $('dlCompare').title=tr('눌러서 조명 밝기를 낮추기 전후를 비교해 보세요','Toggle daylight dimming','調光前後の切替')
   $('dlLamps').hidden=!signal()
   panel.querySelector('.dlScale').hidden=signal()
   const description=clock(hour)+' · '+name(selected)+' · '+status
   cv.setAttribute('aria-label',signal()?description:lecture())
  }
  function lecture(){return name(selected)+' · '+value(selected)}
  function simulation(){
   const useForecast=$('sky').value==='met'
   const external=useForecast?range24.map(i=>window.weatherHour(i)).sort((a,b)=>a.time-b.time):null
   const first=external?new Date(external[0].time):null
   const start=external?range24.find(i=>window.weatherHour(i).time===first.getTime()):$('shift').value==='night'?12:0
   hours=range24.map(i=>(i+start)%24)
   const avgTemp=({80:6,172:20,266:12,355:-4})[$('season').value]??12
   const mean=climate.value==='cold'?-4:climate.value==='warm'?28:avgTemp
   const forecast=external&&climate.value==='auto'
   climate.options[0].textContent=external?tr('외기 예보','Forecast','予報'):tr('계절 모의','Season','季節別')
   forcing=hours.map(h=>({h,on:duty(h),temp:forecast?window.weatherHour(h).temp:mean+5*Math.cos((h-15)*Math.PI/12)}))
   const temps=forcing.map(item=>item.temp)
   dayLabel=fmt(Math.min(...temps),1)+' – '+fmt(Math.max(...temps),1)+' °C'
   if(external)dayLabel+= ' · '+first.toISOString().slice(5,13).replace('T',' ')+' UTC'
   rows=studyInputs(all,{hours:forcing,light:solar,output:daylightOutput},window.pairedLoad)
   byID=new Map(rows.map(row=>[row.room.id,row]))
   panel.querySelector('.dlHours').innerHTML=[0,6,12,18,24].map(i=>'<span>'+String((i+start)%24||(!start&&i?24:0)).padStart(2,'0')+'</span>').join('')
   for(const [i,b] of [...chart.children].entries())b.dataset.h=hours[i]
  }
  function stopStudy(){
   clearInterval(timer);timer=null
   play.textContent='▶ '+tr('재생','Play','再生')
   play.setAttribute('aria-pressed','false')
  }
  play.onclick=()=>{
   if(timer)return stopStudy()
   play.textContent='Ⅱ '+tr('정지','Pause','停止')
   play.setAttribute('aria-pressed','true')
   timer=setInterval(()=>{if(!document.hidden)inspectHour((hour+1)%24)},1100)
  }
  function thermal(r){
   if(Math.abs(r.coolWh)<.05&&Math.abs(r.heatWh)>=.05)return tr('난방','Heating','暖房')
   if(Math.abs(r.heatWh)<.05&&Math.abs(r.coolWh)>=.05)return tr('냉방','Cooling','冷房')
   return tr('냉난방','HVAC','空調')
  }
  function inspectHour(h){
   hour=h
   const r=series.find(v=>v.h===h)
   for(const b of chart.children)b.setAttribute('aria-pressed',String(+b.dataset.h===h))
   const show=n=>net?fmt(n,3):fmt(n*1000,1)
   $('dlHourValue').textContent=clock(h)+'　'+(r.on?
    show(r.base)+' → '+show(r.active)+(peakMode?' kW':net?' kWh':' Wh'):tr('근무 시간 외 · 소등','Off shift · off','勤務外 · 消灯'))
   if(net&&!peakMode){
    const button=$('dlOffset')
    if(lastOffset!==r)lastOffset=null
    const target=matches.length?matches[(matches.indexOf(lastOffset)+1)%matches.length]:largest
    button.disabled=!target
    const action=matches.length?tr('조명','Lights','照明')+(target.lightWh>0?'↓ ':'↑ ')+thermal(target)+(target.hvacWh>0?'↑':'↓'):
     target?tr('변화가 큰 시간','Largest change','変化が最大'):tr('변화 없음','No change','変化なし')
    button.textContent=action+'\n'+(target?(matches.length?(lastOffset?tr('다음 ','Next ','次 '):'↗ '):tr('최대 ','Max ','最大 '))+clock(target.h):'—')
    button.title=target?tr('총사용량 변화','Net change','合計の変化')+' '+fmt(-target.saved*1000,1)+' Wh':action
    button.setAttribute('aria-label',button.textContent+' · '+button.title)
    button.onclick=target?()=>{stopStudy();lastOffset=target;inspectHour(target.h)}:null
    const change=v=>(Math.abs(v)<.05?'':v>0?'+':'−')+fmt(Math.abs(v),1)
    $('dlSplit').textContent=tr('조명','Lights','照明')+' '+change(-r.lightWh)+' · '+thermal(r)+' '+change(r.hvacWh)+' · '+tr('합계','Net','計')+' '+change(-r.saved*1000)+'\u00a0Wh'
   }
   sceneStatus()
   schedule()
  }
  function netView(){
   const group=scope.value==='all'?rows:scope.value==='room'?[selected]:rows.filter(r=>r.room.f===selected.room.f)
   const a=combinedLoad(group)
   const names={lights,heat:tr('난방','Heating','暖房'),cool:tr('냉방','Cooling','冷房'),total:tr('합계','Total','合計')}
   const delta=n=>Math.abs(n)<1e-9?'0.000':(n>0?'−':'+')+fmt(Math.abs(n),3)
   const change=a.total.saved
   $('dlBalance').innerHTML=`<b>${visibleName()} · ${group.length}${tr('실',' rooms','室')}</b><strong>${delta(change)} kWh</strong>`
   const cells=['kWh',tr('조절 전','Before','調光前'),tr('조절 후','After','調光後'),tr('증감','Change','増減')]
   $('dlAmounts').innerHTML=cells.map(s=>'<span>'+s+'</span>').join('')+
     Object.keys(names).map(k=>`<b>${names[k]}</b><span>${fmt(a[k].base,2)}</span><span>${fmt(a[k].active,2)}</span><b class="${a[k].saved<0?'added':''}">${delta(a[k].saved)}</b>`).join('')
   $('dlExplain').textContent=dayLabel+' · '+tr('24시간 모의 · 22°C 설정','24 h model · 22°C target','24時間の試算 · 22°C設定')
   return group
  }
  function showPeaks(){
   const peaks=coincidentPeaks(series)
   const diff=peaks.saved
   const badge=$('dlBalance').querySelector('strong')
   badge.textContent=(Math.abs(diff)<.005?'0.00':(diff>0?'−':'+')+fmt(Math.abs(diff),2))+' kW'
   badge.classList.toggle('added',diff<-.005)
   for(const [key,id,title] of [['base','dlBeforePeak',tr('조절 전','Before','調光前')],['active','dlAfterPeak',tr('조절 후','After','調光後')]]){
    const b=$(id),{h,kw}=peaks[key]
    b.dataset.h=h
    b.innerHTML='<span>'+title+' · '+clock(h)+'</span><b>'+fmt(kw,2)+' kW</b>'
    b.onclick=()=>{stopStudy();if(field){changeField(false);refresh()}dim=key==='active';inspectHour(h)}
   }
   $('dlExplain').textContent=tr('조명과 냉난방을 합쳐 시간당 평균 전력이 가장 높을 때','Lighting + HVAC · highest hourly mean power','照明と空調の合計・1時間平均電力の最大値')
   chart.style.setProperty('--peak',Math.max(.0001,peaks.base.kw,peaks.active.kw))
  }
  function refresh(){
   const group=net?netView():[selected]
   const key=net?'total':'lights'
   series=forcing.map(({h,on})=>{
    const totals=combinedLoad(group,h)
    return {...totals[key],h,on,lightWh:1000*totals.lights.saved,heatWh:-1000*totals.heat.saved,coolWh:-1000*totals.cool.saved,hvacWh:-1000*(totals.heat.saved+totals.cool.saved)}
   })
   $('dlOffsetRow').hidden=!net||peakMode
   matches=offsetHours(series);largest=largestChange(series)
   $('dlAmounts').hidden=peakMode
   $('dlPeaks').hidden=!peakMode
   chart.classList.toggle('peakMode',peakMode)
   if(peakMode)showPeaks()
   const peak=Math.max(0,...series.map(s=>Math.abs(s.saved)))
   for(const [i,b] of [...chart.children].entries()){
    const t=series[i]
    b.style.setProperty('--bar',(peak?Math.abs(t.saved)/peak*100:0)+'%')
    b.classList.toggle('onShift',t.on)
    b.classList.toggle('extra',t.saved<0)
    b.classList.toggle('offsetHour',net&&!peakMode&&matches.includes(t))
    if(peakMode){
     b.style.setProperty('--before',t.base)
     b.style.setProperty('--after',t.active)
    }
    const description=clock(t.h)+' · '+(peakMode?fmt(t.base,3)+' → '+fmt(t.active,3)+' kW':t.on?kwh+' '+fmt(t.saved*1000,1)+' Wh':tr('근무 외','Off shift','勤務時間外'))
    b.title=description+(b.classList.contains('offsetHour')?' · '+thermal(t)+(t.hvacWh>0?'↑':'↓'):'')
    b.setAttribute('aria-label',b.title)
   }
   const shift=$('shift').selectedOptions[0].text,sky=$('sky').selectedOptions[0].text
   $('dlNote').textContent=field?
    tr('칸의 색은 예상 자연광을, 흰 원호는 조명 출력을 나타냅니다. 지점을 누르면 그 위치를 계속 볼 수 있습니다.','Cell color shows modeled daylight. White arcs show lamp output. Tap a point to track it.','マスの色は推定昼光、白い円弧は照明出力。測点をタップして固定できます。'):peakMode?
    tr('카드를 눌러 두 시점을 비교하세요. 시간별 모의값으로, 요금 산정용 최대수요와 다릅니다.','Select a peak to inspect that hour. These modeled averages do not determine utility demand charges.','カードで各ピーク時刻を確認。時間平均の試算で、料金計算用の最大需要とは異なります。'):net?
    tr('조명만 바꿨습니다. 조명에서 나는 열이 줄면 냉방은 줄고 난방은 늘 수 있습니다.','Only lighting changes. Less heat can reduce cooling and increase heating.','照明だけを変更。発熱が減ると冷房は減り、暖房は増える場合があります。'):
    shift+' · '+sky+' · '+(signal()?tr('노란빛은 점등, 하늘색은 창입니다. 조명을 눌러 출력과 자연광을 확인하세요.','Gold shows lit fixtures, cyan marks windows. Tap a light for output and daylight.','黄色は点灯、水色は窓です。照明を押して出力と昼光を確認。'):tr('색이 진할수록 절감 효과가 큽니다.','Darker rooms save more.','濃い色ほど削減効果が大きいです。'))
   $('dlLightPanel').hidden=net;$('dlNet').hidden=!net
   $('dlPeak').setAttribute('aria-pressed',String(peakMode))
   $('dlHVAC').setAttribute('aria-pressed',String(net&&!peakMode));$('dlLight').setAttribute('aria-pressed',String(!net))
   inspectHour(hour)
  }
  function chooseRow(row,keepHour=false){
   if(!row)return
   if(selected?.room.id!==row.room.id)point="max"
   selected=row;probe=-1;viewHits=null
   picker.value=row.room.id
   for(const b of $('dlRanks').children)b.setAttribute('aria-pressed',String(+b.dataset.id===row.room.id))
   const reduction=row.rate==null?'—':fmt(100*row.rate,1)+'%'
   const peak=row.readings.reduce((a,b)=>b.saved>a.saved?b:a)
   $('dlSelection').innerHTML=`<div><b>${name(row)}</b><strong>${fmt(row.saved)} kWh · ${reduction}</strong></div>
    <span>${tr('자연광 연동 전후','Before → after dimming','昼光制御の前後')}　${fmt(row.base)} → ${fmt(row.active)} kWh</span>`
   if(!keepHour){hour=peak.saved>0?peak.h:row.readings[0].h;camera.reset()}
   refresh()
  }
  function renderRanks(keep=false){
   const previous=selected
   ranked=daylightOrder(rows,+floor.value,metric.value)
   high=Math.max(0,ranked[0]?.[metric.value]||0)
   const total=ranked.reduce((acc,r)=>acc+r.saved,0)
   $('dlBasis').textContent=tr('모든 공간에 사람이 있다고 가정','Occupied shift','全室在室の試算')+' · '+
    ranked.length+tr('개 공간',' rooms','室')+' · '+tr('조명 전력량 절감','Lighting saved','照明削減')+' '+fmt(total)+' kWh'
   $('dlMax').textContent=ranked.length?value(ranked[0]):'—'
   picker.replaceChildren(...ranked.map(r=>new Option(names[r.room.f]+' · R'+r.room.id,r.room.id)))
   $('dlRanks').replaceChildren()
   for(const [i,r] of ranked.slice(0,3).entries()){
    const b=document.createElement('button')
    b.dataset.id=r.room.id
    b.innerHTML=`<span>${i+1}</span><b>${name(r)}</b><strong>${value(r)}</strong><i></i>`
    b.style.setProperty('--bar',(high?Math.max(0,r[metric.value])/high*100:0)+'%')
    b.onclick=()=>chooseRow(r)
    $('dlRanks').append(b)
   }
   chooseRow(keep&&previous?byID.get(previous.room.id):ranked[0],keep)
  }
  for(let i=0;i<24;i++){
   const b=document.createElement('button')
   b.type='button'
   b.onclick=()=>{stopStudy();inspectHour(+b.dataset.h)}
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!timer)inspectHour(+b.dataset.h)}
   b.onkeydown=e=>{
    if(!['ArrowRight','ArrowLeft'].includes(e.key))return
    e.preventDefault();stopStudy()
    const next=(i+(e.key==='ArrowLeft'?23:1))%24
    inspectHour(hours[next])
    chart.children[next].focus({preventScroll:true})
   }
   chart.append(b)
  }
  function scrub(e){
   if(e.pointerType==='mouse'||!e.isPrimary||!selected)return
   stopStudy()
   const rect=chart.getBoundingClientRect()
   inspectHour(hours[Math.min(23,Math.max(0,Math.floor((e.clientX-rect.left)*24/rect.width)))])
  }
  chart.addEventListener('pointerdown',scrub);chart.addEventListener('pointermove',scrub)
  function pick(id){chooseRow(byID.get(id),kind.value==='savings')}
  picker.onchange=()=>pick(+picker.value)
  floor.onchange=metric.onchange=()=>renderRanks()
  function resultMode(combined,peak){
   stopStudy();net=combined;peakMode=peak;dim=true;refresh()
  }
  $('dlLight').onclick=()=>resultMode(false,false)
  $('dlHVAC').onclick=()=>resultMode(true,false)
  $('dlPeak').onclick=()=>resultMode(true,true)
  $('dlCompare').onclick=()=>{dim=!dim;sceneStatus();schedule()}
  kind.onchange=()=>{changeField(false);probe=-1;viewHits=null;camera.reset();refresh()}
  scope.onchange=refresh
  climate.onchange=()=>{simulation();renderRanks(true)}
  let originalLabel
  function open(){
   if(drill||panel.open)return
   resume=$('cycle').checked;stop();stopStudy()
   floor.value='-1';metric.value='saved';kind.value='room';climate.value='auto';scope.value='all'
   peakMode=location.hash==='#peak';net=peakMode||location.hash==='#energy';dim=true
   changeField(location.hash==='#sunlight')
   simulation()
   originalLabel=cv.getAttribute('aria-label')
   marker=document.createComment('')
   const stage=cv.closest('.stage')
   stage.before(marker);$('dlStage').append(stage)
   panel.showModal()
   camera.enable(true)
   renderRanks()
  }
  function close(){
   if(!panel.open)return
   stopStudy()
   if(['#daylight','#energy','#peak','#sunlight'].includes(location.hash))history.replaceState(history.state,'',location.pathname+location.search)
   marker.replaceWith(cv.closest('.stage'))
   panel.close()
   if(originalLabel==null)cv.removeAttribute('aria-label')
   else cv.setAttribute('aria-label',originalLabel)
   selected=null;viewHits=null
   camera.reset();camera.enable(view!=='plan');schedule()
   entry.focus({preventScroll:true})
   if(resume&&!drill)$('cycle').click()
  }
  entry.onclick=open
  const fromLink=()=>{if(['#daylight','#energy','#peak','#sunlight'].includes(location.hash)&&!$('tourDesk').open)open()}
  window.addEventListener('load',fromLink,{once:true})
  window.addEventListener('hashchange',fromLink)
  $('dlClose').onclick=close
  panel.oncancel=e=>{e.preventDefault();close()}
  return {get room(){return selected?.room},pick,draw,inspect,
   color(id){
    const row=ranked.find(v=>v.room.id===id)
    return row?ramp(high?Math.max(0,row[metric.value]/high):0):'#bdc8ce'
   },
   caption:lecture
  }
 })()
}
