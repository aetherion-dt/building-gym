;(() => {
 // Source: MeteoSwiss, CC BY. KLO t_recent, 2026-12-20 UTC, hourly samples.
 const radiation=[2, 2, 1, 2, 1, 2, 1, 2, 12, 19, 47, 47, 59, 42, 67, 32, 2, 1, 1, 2, 1, 2, 1, 1]
 // A malformed source record is different from an injected communication fault.
 function checkRecord(values){
  if(!Array.isArray(values)||values.length!==24)return '정시 표본 24개가 필요합니다.'
  for(let h=0;h<24;h++){
   const g=values[h]
   if(!Number.isInteger(g)||g<0||g>1600)return h+'시 UTC 일사량을 확인하세요.'
  }
  return ''
 }
 const issue=checkRecord(radiation)
 // One fixed 30 W light and 47 dimmable lights in an occupied window zone.
 function simulate({irradiance}){
  const daylight=Math.round(75*Math.min(1,irradiance/800))
  const level=Math.max(10,80-daylight)
  return {zones:[{level,watts:30+47*30*level/100}]}
 }
 const validAge=age=>age>=0&&age<=30*60000
 function observation(h,mode){
  if(!Number.isInteger(h)||h<0||h>23)throw RangeError('hour')
  if(!['normal','late','gap','intermittent'].includes(mode))throw RangeError('mode')
  const fault=(h>=10&&h<15&&mode!=='normal')||(mode==='intermittent'&&h===16)
  const age=fault&&mode==='late'?60:0
  const received=fault&&mode!=='late'?null:radiation[h-age/60]
  const usable=received!==null&&validAge(age*60000)
  return {received,usable}
 }
 // Retrospective evidence for the fixed 15:00 comparison, never a live control rule.
 function canCompare(mode){
  return mode!=='normal'&&observation(15,mode).usable&&observation(16,mode).usable
 }
 function replay(h,mode,simulate){
  if(issue)throw Error(issue)
  const {received,usable}=observation(h,mode)
  const zone=g=>simulate({floors:1,irradiance:g}).zones[0]
  const baseline=zone(radiation[h])
  const actual=usable?baseline:zone(0)
  return {baseline,actual,received,usable,delta:Number((actual.watts-baseline.watts).toFixed(1))}
 }
 function transitions(mode){
  const events=[]
  let prior=replay(0,mode,simulate)
  for(let h=1;h<radiation.length;h++){
   const current=replay(h,mode,simulate)
   if(current.usable!==prior.usable){
    events.push({
     hour:h,
     state:current.usable?'resumed':current.received===null?'missing':'late',
     normal:[prior.baseline.level,current.baseline.level],
     selected:[prior.actual.level,current.actual.level]
    })
   }
   prior=current
  }
  return events
 }
 function reviewFirst(mode){
  const rows=transitions(mode)
  if(!rows.length)return null
  const repeat=rows.find((row,i)=>i>0 && row.state!=='resumed' &&
    rows[i-1].state==='resumed' && row.hour===rows[i-1].hour+1)
  const magnitude=row=>Math.abs(explainChange(row.hour,mode).total)
  const event=repeat||rows.reduce((best,row)=>magnitude(row)>magnitude(best)?row:best)
  const {hour}=event
  return {
   hour,repeat:!!repeat,
   before:replay(hour-1,mode,simulate).actual.watts,
   after:replay(hour,mode,simulate).actual.watts
  }
 }
 function explainChange(h,mode){
  if(h===0)return null
  const prev=replay(h-1,mode,simulate)
  const now=replay(h,mode,simulate)
  const watts=n=>Number(n.toFixed(1))
  return {
   daylight:watts(now.baseline.watts-prev.baseline.watts),
   fault:watts(now.delta-prev.delta),
   total:watts(now.actual.watts-prev.actual.watts)
  }
 }
 function screenLimit(mode,limit){
  if(!Number.isFinite(limit)||limit<0)throw RangeError('limit')
  const crossings=[],worsened=[]
  let existing=0
  radiation.forEach((_,h)=>{
   const {baseline,actual}=replay(h,mode,simulate)
   if(baseline.watts>limit){
    existing++
    if(actual.watts>baseline.watts)worsened.push({
     hour:h,before:baseline.watts-limit,after:actual.watts-limit,
     increase:Number((actual.watts-baseline.watts).toFixed(1))
    })
   }
   else if(actual.watts>limit)crossings.push(h)
  })
  return {existing,crossings,worsened}
 }
 function peakHours(mode,simulate){
  if(mode==='normal')return null
  const hours=[]
  let max=0
  for(let h=0;h<24;h++){
   const {usable,delta}=replay(h,mode,simulate)
   if(usable||delta<=0||delta<max)continue
   if(delta>max)hours.length=0
   max=delta
   hours.push(h)
  }
  return {max,hours}
 }
 function recovery(mode,simulate,step=1,irradiance=radiation[15]){
  if(!canCompare(mode))return null
  if(![1,2,3].includes(step))throw RangeError('step')
  const start=replay(14,mode,simulate).actual
  const target=simulate({floors:1,irradiance}).zones[0]
  // Immediate recovery must still reach the target when the correction exceeds three points.
  const drop=step===3?start.level-target.level:step
  const levels=Array.from({length:10},(_,i)=>Math.max(target.level,start.level-(i+1)*drop))
  // Fixed occupancy and excluded fixture count make watts linear in level.
  const span=start.level-target.level
  const watts=levels.map(l=>target.watts+(start.watts-target.watts)*(l-target.level)/(span||1))
  const instantWh=target.watts*10/60
  const gradualWh=watts.reduce((a,b)=>a+b,0)/60
  return {watts,firstDrop:start.level-levels[0],targetMinute:levels.indexOf(target.level),levels,start:start.level,target:target.level,instantWh,gradualWh,extraWh:gradualWh-instantWh}
 }
 function recoveryMinutes(mode,limit,irradiance=radiation[15]){
  if(!Number.isFinite(limit)||limit<0)throw RangeError('limit')
  if(!canCompare(mode))return null
  return [1,2,3].map(rate=>{
   const {watts}=recovery(mode,simulate,rate,irradiance)
   return watts.filter(w=>Number(w.toFixed(6))>limit).length
  })
 }
 function checkBudget(allowed){
  if(!Number.isInteger(allowed)||allowed<0||allowed>10)throw RangeError('allowed')
 }
 function minimumLimits(mode,allowed){
  checkBudget(allowed)
  if(!canCompare(mode))return null
  return [1,2,3].map(rate=>{
   // Equality is allowed. Skip the highest samples covered by the time budget.
   const {watts}=recovery(mode,simulate,rate)
   const threshold=watts.slice().sort((a,b)=>b-a)[allowed]??0
   return Number(threshold.toFixed(6))
  })
 }
 function slowestFit(minutes,allowed){
  checkBudget(allowed)
  const index=minutes.findIndex(n=>n<=allowed)
  return index<0?null:index+1
 }
 function sensitivity(mode,limit,allowed,spread){
  if(!Number.isInteger(spread)||spread<0||spread>100)throw RangeError('spread')
  if(!canCompare(mode))return null
  return [-spread,0,spread].map(offset=>{
   const irradiance=Math.max(0,radiation[15]+offset)
   const minutes=recoveryMinutes(mode,limit,irradiance)
   return {irradiance,minutes,rate:slowestFit(minutes,allowed)}
  })
 }
 function fleetDay(mode,zones=1000,missingPresence=false,link="online",inspect=0){
  if(issue)throw Error(issue)
  if(!Number.isInteger(zones)||zones<1||zones>1000)throw RangeError('zones')
  const policies=['예약 100%','재실 80%','창가값 일괄','구역별 일광'].map(name=>({name,kwh:0,short:0}))
  if(!['online','hold','local'].includes(link))throw RangeError('link')
  const details=inspect?Array.from({length:zones},(_,z)=>({
   id:z+1,units:0,short:[],idle:[],unknown:[]
  })):null
  const prior=new Uint8Array(zones*4)
  const lit=[0,0,0,0]
  let occupied=0,unknown=0,missing=0
  for(let h=0;h<24;h++){
   const obs=observation(h,mode)
   const open=h>=8&&h<18
   const windowCredit=obs.usable?Math.round(75*obs.received/800):0
   for(let z=0;z<zones;z++){
    const present=open&&(z*37+h*17)%100<(h===12?35:70)
    const lost=open&&missingPresence&&z%10===0
    const credit=Math.round(windowCredit*[1,0.6,0.25,0][z%4])
    const fallback=lost?80:0
    const levels=[open?100:0,...[0,windowCredit,credit].map(c=>
      !present||lost?fallback:Math.max(10,80-c))]
    if(lost)missing++
    if(present){
     occupied++
     if(lost||!obs.usable)unknown++
    }
    policies.forEach((row,i)=>{
     // One fixed fixture per zone. Each hourly sample represents one hour.
     const index=z*4+i
     if(link!=='online'&&z%10===3&&h>=11&&h<15){
      levels[i]=link==='hold'?prior[index]:80
     }
     prior[index]=levels[i]
     if(levels[i]>0)lit[i]++
     row.kwh+=100+47*levels[i]
     const short=present&&!lost&&obs.usable&&levels[i]+credit<80
     if(short)row.short++
     if(details&&i===inspect){
      const zone=details[z]
      zone.units+=100+47*levels[i]
      if(short)zone.short.push(h)
      if(!present&&!lost&&levels[i]>0)zone.idle.push(h)
      if(lost||(present&&!obs.usable))zone.unknown.push(h)
     }
    })
   }
  }
  const baseline=policies[0].kwh
  for(const row of policies){
   row.saving=100*(baseline-row.kwh)/baseline
   row.kwh=row.kwh*30/100000
  }
  policies.forEach((row,i)=>{row.litHours=lit[i]/zones})
  return {occupied,unknown,missing,policies,details}
 }
 function zoneReview(mode,zones,lost,policy){
  if(![1,2,3].includes(policy))throw RangeError('policy')
  const normal=fleetDay(mode,zones,lost,'online',policy)
  const held=fleetDay(mode,zones,lost,'hold',policy)
  const eligible=[],inspect=[]
  const timer=normal.policies[0].kwh/zones
  normal.details.forEach((row,i)=>{
   const fault=held.details[i]
   const item={...row,kwh:row.units*0.0003,saving:timer-row.units*0.0003,
    heldKwh:fault.units*0.0003,restoredSaving:(fault.units-row.units)*0.0003,
    restoredIdle:row.idle,heldShort:fault.short,idle:fault.idle}
   if(row.short.length||row.unknown.length||fault.short.length||fault.idle.length)
    inspect.push(item)
   else if(item.saving>0)eligible.push(item)
  })
  eligible.sort((a,b)=>b.saving-a.saving||a.id-b.id)
  inspect.sort((a,b)=>Math.max(b.short.length,b.heldShort.length)-Math.max(a.short.length,a.heldShort.length)||
   b.unknown.length-a.unknown.length||b.idle.length-a.idle.length||a.id-b.id)
  return {eligible,inspect}

 }
 function repairBudget(z,price,days){
  if(!Number.isFinite(price)||price<0||!Number.isInteger(days)||days<1||days>365)throw RangeError('repair assumptions')
  const daily=z.restoredSaving*price
  const limit=z.unknown.length||z.short.length?null:Math.max(0,daily*days)
  return {daily,limit}
 }
 function investment(reference,policy,{price,days,cost,rated,used}){
  if(![price,days,cost,rated,used].every(v=>Number.isFinite(v)&&v>=0)||
     !Number.isInteger(days)||days<1||days>365||rated===0)throw RangeError('assumptions')
  const annual=(reference.kwh-policy.kwh)*days*price
  const remaining=Math.max(0,rated-used)
  return {annual,payback:annual>0?cost/annual:null,remaining,
    years:remaining===0?0:policy.litHours>0?remaining/(days*policy.litHours):null}
 }
 function monthlyComparison(rows,daily=false){
  if(!Array.isArray(rows)||rows.length!==24)throw Error('month count')
  const values=Array.from(rows,(row,i)=>{
   const year=2016+Math.floor(i/12),month=i%12+1
   const days=new Date(Date.UTC(year,month,0)).getUTCDate()
   if(!Array.isArray(row)||row[0]!==year+'-'+String(month).padStart(2,'0')||
      row[1]!==days*24||!Number.isFinite(row[2])||row[2]<=0)throw Error('invalid month')
   return row[2]/(daily?days:1)
  })
  return values.slice(0,12).map((before,i)=>{
   const after=values[i+12]
   return {before,after,percent:100*(after-before)/before}
  })
 }
 if(typeof module!=='undefined'){module.exports={repairBudget,zoneReview,monthlyComparison,investment,fleetDay,reviewFirst,transitions,sensitivity,minimumLimits,slowestFit,recoveryMinutes,screenLimit,explainChange,checkRecord,simulate,replay,recovery,peakHours};return}
 const get=id=>document.getElementById(id)
 if(!get('solar'))return
 function showBuilding(){
  let selected=4
  const grid=get('monthGrid')
  function draw(){
   const daily=get('basis').selectedIndex===1
   const unit=daily?' kWh/일':' kWh'
   const rows=monthlyComparison(buildingMonths,daily)
   const peak=Math.max(...rows.flatMap(r=>[r.before,r.after]))
   const fmt=v=>v.toLocaleString('ko-KR',{maximumFractionDigits:2})
   const label=(r,i)=>(i+1)+'월 · 2016년 '+fmt(r.before)+unit+' → 2017년 '+fmt(r.after)+unit+
    ' ('+(r.percent>0?'+':'')+r.percent.toFixed(1)+'%)'
   function pick(i){
    selected=i
    get('monthText').textContent=label(rows[i],i)
    get('hoursChecked').textContent='시간 표본 '+buildingMonths[i][1]+' / '+buildingMonths[i+12][1]+'개 · 두 달 모두 누락 없음. '
    Array.from(grid.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
   }
   grid.replaceChildren()
   rows.forEach((row,i)=>{
    const button=document.createElement('button')
    button.setAttribute('aria-label',label(row,i))
    button.textContent=(i+1)+'월'
    for(const value of [row.before,row.after]){
     const bar=document.createElement('i')
     bar.style.width=100*value/peak+'%'
     button.append(bar)
    }
    button.onclick=()=>pick(i)
    grid.append(button)
   })
   pick(selected)
  }
  try{draw();get('basis').onchange=draw}
  catch{get('basis').disabled=true;get('monthText').textContent='월별 자료 누락 또는 형식 오류 · 건물 비교 중지'}
 }
 showBuilding()
 const quality=get('recordStatus')
 if(issue){
  get('replayPanel').hidden=true
  quality.setAttribute('role','alert')
  quality.textContent='저장본 오류 · '+issue+' 원본을 확인할 때까지 비교를 중단합니다.'
  return
 }
 quality.textContent='저장본 검사 · 정시 표본 24/24 · 개수와 값 범위 확인'
 let timer
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function stop(){
  clearInterval(timer);get('stopSky').disabled=true
 }
 function show(time,g,comparison){
  const q=comparison.actual
  get('peakBox').hidden=get('skyFault').value==='normal'
  get('obs').textContent=time+' UTC · 관측 '+g+' W/m²'
  get('lightResult').textContent='출력 80% → '+q.level+'%'
  get('wattsResult').textContent='구역 1,158 W → '+q.watts.toFixed(1)+' W'
  get('lightBar').style.width=q.level+'%'
  get('skyHour').setAttribute('aria-valuetext',get('skyHour').value+'시 UTC')
 }
 let step=1,previous=''
 function compareRecovery(){
  const mode=get('skyFault').value
  const key=mode+step
  if(previous===key)return
  previous=key
  const r=recovery(mode,simulate,step)
  get('tryGap').hidden=mode!=='normal'
  get('ramp').hidden=!r
  get('duration').hidden=!r
  updateDuration()
  if(!r){
   get('rampResult').textContent=mode==='normal'?'정상 수신 중에는 복구가 필요하지 않습니다.':
    '15시 복구 비교 보류 · 15시에는 수신했지만 16시 표본이 없습니다. 두 정시 표본이 모두 있어야 복구 방식을 비교합니다.'
   return
  }
  for(const b of get('ramp').children)b.setAttribute('aria-pressed',Number(b.dataset.step)===step)
  const guidance=['첫 변화폭을 가장 작게 유지합니다.','두 번에 나눠 목표 출력에 도달합니다.','즉시 목표에 도달해 추가 소비가 없습니다.'][step-1]
  const path=[r.start,...r.levels.slice(0,r.targetMinute+1)].join(' → ')
  const metric=(label,value)=>'<div class="metricLine"><span>'+label+'</span><b>'+value+'</b></div>'
  get('rampResult').innerHTML='<p>'+guidance+'</p>'+
    metric('분당 한도 '+step+'%p',path+'%')+
    metric('첫 감소폭',r.firstDrop+'%p')+
    metric('목표 도달',r.targetMinute+'분 후')+
    metric('10분 전력량',r.gradualWh.toFixed(3)+' Wh')+
    metric('즉시 대비 추가','+'+r.extraWh.toFixed(3)+' Wh')+
    '<small>즉시 복구 기준 · '+(r.start-r.target)+'%p 감소 · '+r.instantWh.toFixed(3)+' Wh</small>'
 }
 for(const b of get('ramp').children)b.onclick=()=>{step=Number(b.dataset.step);compareRecovery()}
 get('tryGap').onclick=()=>{
  get('skyFault').value='gap';get('skyHour').value=15;manual()
  get('ramp').children[step-1].focus({preventScroll:true})
  get('recovery').scrollIntoView({block:'nearest'})
 }
 let peakMode
 function showPeaks(mode,h){
  const links=get('peakLinks')
  if(mode!==peakMode){
   peakMode=mode
   links.replaceChildren()
   const peaks=peakHours(mode,simulate)
   if(!peaks)return
   get('peakText').textContent=peaks.hours.length?
    '장애 중 최대 증가 +'+peaks.max.toFixed(1)+' W · '+peaks.hours.length+'개 시점':'전력 증가 없음'
   for(const hour of peaks.hours){
    const b=document.createElement('button')
    b.textContent=hour+':00 UTC'
    b.dataset.hour=hour
    b.onclick=()=>{get('skyHour').value=hour;manual()}
    links.append(b)
   }
  }
  for(const b of links.children)b.setAttribute('aria-pressed',+b.dataset.hour===h)
 }
 let lastScreen
 function showLimit(mode,h){
  const input=get('limitW')
  const links=get('limitLinks')
  const worse=get('worseLinks')
  const key=mode+':'+input.value
  if(lastScreen!==key){
   lastScreen=key
   links.replaceChildren()
   worse.replaceChildren()
   get('worseBox').hidden=true
   input.setAttribute('aria-invalid',String(!input.validity.valid))
   if(!input.validity.valid){
    get('limitStatus').textContent='0 이상의 전력값을 입력하세요.'
    return
   }
   const {existing,crossings,worsened}=screenLimit(mode,input.valueAsNumber)
   get('limitStatus').textContent='24개 표본 중 정상 초과 '+existing+'개 · 장애로 추가 초과 '+crossings.length+'개'
   get('worseBox').hidden=false
   get('worseCount').textContent='정상 초과 중 장애로 악화된 시각 '+worsened.length+'개'
   function addHour(group,hour,label){
    const button=document.createElement('button')
    button.textContent=hour+':00'+label
    button.dataset.hour=hour
    button.onclick=()=>{
     get('skyHour').value=hour
     manual()
     get('skyDelta').scrollIntoView({block:'nearest'})
    }
    group.append(button)
   }
   for(const hour of crossings)addHour(links,hour,'')
   const excess=v=>v<0.05?'<0.1':v.toFixed(1)
   for(const row of worsened){
    addHour(worse,row.hour,' · '+excess(row.before)+' → '+excess(row.after)+' W (+'+row.increase.toFixed(1)+' W)')
   }
  }
  for(const group of [links,worse]){
   for(const button of group.children)button.setAttribute('aria-pressed',String(+button.dataset.hour===h))
  }
 }
 const allowed=get('allowed')
 const choose=get('choose')
 allowed.onchange=updateDuration
 choose.onclick=()=>{
  const button=get('ramp').children[Number(choose.dataset.rate)-1]
  button.click()
  button.focus()
 }
 get('spread').onchange=updateDuration
 function updateDuration(){
  const input=get('recoveryW')
  const mode=get('skyFault').value
  const output=get('durationResult')
  const fit=get('fit')
  get('shortfall').hidden=true
  get('boundaries').replaceChildren()
  fit.textContent=''
  get('scenarios').replaceChildren()
  get('sensitivityNote').textContent=''
  choose.hidden=true
  delete choose.dataset.rate
  if(!canCompare(mode)){output.textContent='';return}
  input.setAttribute('aria-invalid',String(!input.validity.valid))
  if(!input.validity.valid){output.textContent='0 이상의 한도를 입력하세요.';return}
  const minutes=recoveryMinutes(mode,input.valueAsNumber)
  const rate=slowestFit(minutes,Number(allowed.value))
  const cases=sensitivity(mode,input.valueAsNumber,Number(allowed.value),Number(get('spread').value))
  get('sensitivityNote').textContent=cases.some(c=>c.rate!==rate)
   ?'일사량 가정에 따라 조건을 충족하는 방식이 달라집니다.'
   :'세 경우 모두 가장 완만한 방식이 같습니다.'
  if(cases.every(c=>c.rate===null))get('sensitivityNote').textContent='세 경우 모두 조건을 충족하지 못합니다.'
  cases.forEach(({irradiance,minutes,rate},i)=>{
   const row=document.createElement('div')
   row.className='line'
   const label=document.createElement('span')
   label.textContent=['하한','관측','상한'][i]+' '+irradiance+' W/m²'
   const result=document.createElement('b')
   result.textContent=minutes[step-1]+'분 · '+['충족 없음','1%p/분','2%p/분','즉시'][rate??0]
   row.append(label,result)
   get('scenarios').append(row)
  })
  if(rate===null){
   get('shortfall').hidden=false
   minimumLimits(mode,Number(allowed.value)).forEach((minimum,i)=>{
    const gap=minimum-input.valueAsNumber
    const row=document.createElement('div')
    row.className='line'
    const label=document.createElement('span')
    label.textContent=['1%p/분','2%p/분','즉시'][i]
    const value=document.createElement('b')
    value.textContent=minimum.toFixed(1)+' W · 차이 '+(gap<0.01?'<0.01':gap.toFixed(2))+' W'
    row.append(label,value)
    get('boundaries').append(row)
   })
   fit.textContent='세 방식 모두 허용 시간을 넘습니다. 최소 초과 시간은 '+Math.min(...minutes)+'분입니다.'
  }else{
   fit.textContent='조건을 충족하는 가장 완만한 방식 · 분당 '+rate+'%p 감소 · '+minutes[rate-1]+'분 초과'+(rate===step?' (현재 선택)':'')
   choose.dataset.rate=rate
   choose.hidden=rate===step
  }
  const extra=minutes[step-1]-minutes[2]
  output.textContent='선택 '+minutes[step-1]+'분 · 즉시 '+minutes[2]+'분 · 추가 '+extra+'분'
  if(minutes[2]===10)output.textContent+=' — 즉시 복구해도 10분 내내 초과합니다.'
 }
 for(const id of ['limitW','recoveryW']){
  get(id).oninput=()=>{
   get(id==='limitW'?'recoveryW':'limitW').value=get(id).value
   showLimit(get('skyFault').value,+get('skyHour').value)
   updateDuration()
  }
 }
 let eventMode
 function showTransitions(mode,h){
  const list=get('events')
  if(eventMode!==mode){
   eventMode=mode
   const rows=transitions(mode)
   const pick=reviewFirst(mode)
   const box=get('priority')
   box.hidden=!pick
   box.replaceChildren()
   if(pick){
    const reason=document.createElement('b')
    reason.textContent=pick.repeat?'우선 확인 · 재수신 직후 다시 누락':'우선 확인 · 수신 전환 중 최대 전력 변화폭'
    const compare=document.createElement('div')
    compare.textContent=(pick.hour-1)+'시 → '+pick.hour+'시 UTC · '+pick.before.toFixed(1)+' → '+pick.after.toFixed(1)+' W'
    const jump=document.createElement('button')
    jump.dataset.hour=pick.hour
    jump.textContent=pick.hour+'시 전환 확인'
    jump.onclick=()=>{get('skyHour').value=pick.hour;manual()}
    box.append(reason,compare,jump)
   }
   get('eventTitle').textContent='수신 상태 전환 · '+rows.length+'회'
   list.replaceChildren()
   if(!rows.length)list.textContent='정상 수신 유지 · 장애 모의를 선택하면 전환 시각을 비교합니다.'
   else{
    const labels={resumed:'재수신',missing:'누락',late:'지연'}
    for(const row of rows){
     const button=document.createElement('button')
     button.dataset.hour=row.hour
     const time=row.hour+'시 '+labels[row.state]
     const values=[time,row.normal.join(' → '),row.selected.join(' → ')]
     button.setAttribute('aria-label',time+' UTC, 정상 출력 '+values[1]+'%, 선택 출력 '+values[2]+'%')
     for(const value of values){
      const cell=document.createElement('span')
      cell.textContent=value
      button.append(cell)
     }
     button.onclick=()=>{get('skyHour').value=row.hour;manual()}
     list.append(button)
    }
   }
   get('eventLabels').hidden=!rows.length
  }
  const jump=get('priority').querySelector('button')
  if(jump)jump.setAttribute('aria-pressed',String(jump.dataset.hour===String(h)))
  for(const b of list.children)b.setAttribute('aria-pressed',String(+b.dataset.hour===h))
 }
 function drawReview(review){
  const list=get('zoneList')
  const label=z=>'Z'+String(z.id).padStart(4,'0')
  const detail=get('zoneDetail')
  function display(){
   const inspect=get('viewZones').value==='inspect'
   const repair=get('viewZones').value==='repair'
   const rows=repair?review.inspect.filter(z=>repairBudget(z,1,1).limit>0)
    .sort((a,b)=>b.restoredSaving-a.restoredSaving||a.id-b.id):inspect?review.inspect:review.eligible
   get('zoneCount').textContent='절감 후보 '+review.eligible.length+'곳 · 점검 우선 '+review.inspect.length+'곳'
   get('price').oninput=get('days').oninput=null
   list.replaceChildren()
   detail.textContent=rows.length?'':inspect?'현재 조건에 점검 대상이 없습니다.':'조건을 통과한 후보가 없습니다. 점검 목록에서 원인을 확인하세요.'
   const hours=values=>values.length?values.join(', ')+'시':'없음'
   function select(z){
    for(const b of list.children)b.setAttribute('aria-pressed',String(+b.value===z.id))
    const delta=z.restoredSaving
    const effect=delta===0?'전력량 변화 없음':Math.abs(delta).toFixed(3)+' kWh/일 '+(delta>0?'절감':'추가 사용')
    const affected=(z.id-1)%10===3
    detail.innerHTML='<b>'+label(z)+' · 모의 조명</b><br>'+
     (affected?'11–14시 직전 출력 유지 → 통신 복구 가정':'통신 장애 대상 외 · 동일 정책 유지')+
     '<br>일 전력량 '+z.heldKwh.toFixed(3)+' → '+z.kwh.toFixed(3)+' kWh <strong>'+effect+'</strong>'+
     '<br>재실 밝기 부족 '+z.heldShort.length+' → '+z.short.length+'시간'+
     '<br>빈 구역 점등 '+z.idle.length+' → '+z.restoredIdle.length+'시간'+
     '<br>판정 보류 '+z.unknown.length+'시간 · 양쪽 동일'+
     (z.unknown.length?'<br><strong>누락·지연 입력 확인 전 밝기 개선 판단 보류</strong>':'')+
     (affected?'<p id="repairCost"></p>':'')+
     '<details><summary>시간별 근거 보기 (UTC)</summary>동일 일사·재실 입력, 하루 전체 비교. 전력량은 미상 시 대체 출력 포함.'+
     '<br>부족 전 → 후 '+hours(z.heldShort)+' → '+hours(z.short)+
     '<br>빈 구역 점등 전 → 후 '+hours(z.idle)+' → '+hours(z.restoredIdle)+
     '<br>입력 확인 필요 '+hours(z.unknown)+'</details>'
    function updateCost(){
     if(!affected)return
     const out=get('repairCost')
     if(!get('price').validity.valid||!get('days').validity.valid){
      out.textContent='전기 단가와 운영일을 확인하세요.'
      return
     }
     const price=get('price').valueAsNumber, days=get('days').valueAsNumber
     const {daily,limit}=repairBudget(z,price,days)
     const won=v=>v.toLocaleString('ko-KR',{maximumFractionDigits:2})+'원'
     out.textContent='구역 전기료 · '+won(price)+'/kWh 기준 '+won(Math.abs(daily))+'/일 '+
      (daily>0?'절감':daily<0?'증가':'변동 없음')+' · '+
      (limit===null?'복구비 판단 보류 · 입력 또는 잔여 밝기 부족 확인':
       limit===0?'전기료로 복구비 회수 불가 · 밝기 효과 별도 검토':
       '연간 절감 상한 = 1년 손익분기 복구비 '+won(limit)+' (매년 '+days+'일 모두 같은 장애 가정)')
    }
    get('price').oninput=get('days').oninput=updateCost
    updateCost()
   }
   for(const z of rows.slice(0,5)){
    const b=document.createElement('button')
    b.value=z.id
    const reason=z.short.length||z.heldShort.length?'밝기 부족':z.unknown.length?'입력 확인':'빈 구역 점등'
    b.textContent=label(z)+' · '+(inspect?reason:(repair?z.restoredSaving:z.saving).toFixed(2)+' kWh/일')
    b.onclick=()=>select(z)
    list.append(b)
   }
   if(rows.length)select(rows[0])
  }
  get('viewZones').onchange=display
  display()
 }
 let fleetKey
 function showFleet(){
  const mode=get('skyFault').value
  const zones=Number(get('zones').value)
  const lost=get('lostPresence').checked
  const key=[mode,zones,lost].join('/')
  if(key===fleetKey)return
  fleetKey=key
  const {occupied,unknown,missing,policies}=fleetDay(mode,zones,lost)
  const failure=['hold','local'].map(link=>fleetDay(mode,zones,lost,link).policies)
  let lastPolicy
  function report(){
   const i=get('plan').selectedIndex+1
   const policy=policies[i]
   if(i!==lastPolicy){
    drawReview(zoneReview(mode,zones,lost,i))
    lastPolicy=i
   }
   const out=get('estimates')
   get('faultTable').innerHTML=[policy,...failure.map(rows=>rows[i])].map((row,j)=>
    '<tr><th scope="row">'+['정상 통신','직전 유지','로컬 80%'][j]+'</th><td>'+fmt(row.kwh)+'</td><td>'+fmt(row.short)+'</td><td>'+fmt(row.litHours)+'</td></tr>').join('')
   get('faultScope').textContent=fmt(zones/10*47)+'등 통신 중단 · 11–15시 UTC · 15시 정책 복귀'
   const fields=['price','days','cost','rated','used']
   if(fields.some(id=>!get(id).validity.valid)){
    out.textContent='입력 범위를 확인하세요. 연간 운영일은 1–365일, 기준 수명은 1시간 이상입니다.'
    return
   }
   const assumptions=Object.fromEntries(fields.map(id=>[id,get(id).valueAsNumber]))
   const result=investment(policies[0],policy,assumptions)
   const years=v=>v===null?'산정 불가':v===0?'0년':v<0.01?'0.01년 미만':v.toFixed(2)+'년'
   function fmt(v){return v.toLocaleString('ko-KR',{maximumFractionDigits:2})}
   out.textContent='정상 통신 기준 · 제어등 평균 '+fmt(policy.litHours)+'시간/일 · 기준까지 '+fmt(result.remaining)+'시간 ('+years(result.years)+') · 연간 추정 절감액 '+fmt(Math.round(result.annual))+'원 · 단순 회수 '+years(result.payback)
  }
  get('analysis').oninput=report
  report()
  const n=v=>v.toLocaleString('ko-KR')
  get('fleetCount').textContent='재실 '+n(occupied)+'구역·시간 중 판정 가능 '+n(occupied-unknown)+' · 판정 불가 '+n(unknown)+' / 재실 입력 누락 '+n(missing)+'구역·시간'
  get('fleetRows').innerHTML=policies.map(row=>'<tr><th scope="row">'+row.name+'</th><td>'+n(+row.kwh.toFixed(1))+'</td><td>'+row.saving.toFixed(1)+'%</td><td>'+n(row.short)+'</td></tr>').join('')
  get('tradeoff').textContent='창가값을 모든 구역에 쓰면 구역별 보정보다 '+(policies[3].kwh-policies[2].kwh).toFixed(1)+' kWh 적게 쓰고, 판정 가능한 밝기 부족은 '+n(policies[2].short-policies[3].short)+'구역·시간 늘어납니다.'
 }
 get('zones').onchange=get('lostPresence').onchange=showFleet
 function sample(){
  showFleet()
  compareRecovery()
  const h=+get('skyHour').value
  const mode=get('skyFault').value
  showTransitions(mode,h)
  showPeaks(mode,h)
  showLimit(mode,h)
  const r=replay(h,mode,simulate)
  const change=explainChange(h,mode)
  const signed=n=>(n>0?'+':'')+n.toFixed(1)+' W'
  get('change').textContent=change?
   (h-1)+'시 → '+h+'시 UTC · 전력 변화 '+signed(change.total):
   '00시 · 비교할 전날 표본이 없습니다.'
  get('sources').textContent=change?
   '정상 일사량 반영 시 '+signed(change.daylight)+' / 장애 영향의 변화 '+signed(change.fault):''
  const accepted=radiation.filter((_,i)=>observation(i,mode).usable).length
  const excluded=radiation.length-accepted
  const coverage='제어 입력 '+accepted+'/'+radiation.length+' 사용'+
    (excluded?' · '+(mode==='late'?'지연 '+excluded+'개 제외':'누락 '+excluded+'개 모의'):'')
  if(get('coverage').textContent!==coverage)get('coverage').textContent=coverage
  show('2026-12-20 '+String(h).padStart(2,'0')+':00',radiation[h],r)
  const resumed=h>0&&r.usable&&!observation(h-1,mode).usable
  const state=r.usable?(resumed?'첫 재수신 · 이 시점만 확인':'정상 수신'):
    (r.received===null?'누락':'지연 · '+(h-1)+'시 '+r.received+' W/m² 제외')+' · 일광 보정 중지'
  get('skyDelta').textContent=state+' ｜ 정상 '+r.baseline.level+'% · '+r.baseline.watts.toFixed(1)+' W → 모의 '+r.actual.level+'% · '+r.actual.watts.toFixed(1)+' W ｜ 정상 대비 '+(r.delta>0?'+':'')+r.delta.toFixed(1)+' W'
 }
 function manual(){stop();get('skyNote').textContent='저장본 · 시간 슬라이더로 비교';sample()}
 get('skyFault').onchange=manual
 get('skyHour').oninput=manual
 get('stopSky').onclick=manual
 get('playSky').onclick=()=>{
  stop()
  if(reduced.matches){manual();get('skyNote').textContent='동작 줄이기 사용 중 · 슬라이더로 시각을 선택하세요.';return}
  get('skyHour').value=7;sample()
  get('skyNote').textContent='저장본 재생 중 · 1초당 1시간'
  get('stopSky').disabled=false
  timer=setInterval(()=>{
   if(reduced.matches){manual();get('skyNote').textContent='동작 줄이기 사용 중 · 슬라이더로 시각을 선택하세요.';return}
   get('skyHour').stepUp();sample()
   if(+get('skyHour').value===23)manual()
  },1000)
 }
 manual()
})()
