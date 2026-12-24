/* Floor plan, day line and wording shared by the policy comparison and the request desk. */
;(()=>{
 const params=new URLSearchParams(location.search)
 const lang=(params.get('lang')||window.labLocale?.lang||document.documentElement.lang||'ko').slice(0,2)
 document.documentElement.lang=lang
 const say=(ko,en,ja)=>lang==='en'?en:lang==='ja'?ja:ko
 const n=(v,d=0)=>v.toLocaleString({ko:'ko-KR',ja:'ja-JP'}[lang]??'en-US',{minimumFractionDigits:d,maximumFractionDigits:d})
 const range=count=>Array.from({length:count},(_,i)=>i)
 const zone=i=>'ABCD'[Math.floor(i/5)]+(i%5+1)
 const power=v=>n(v,Math.abs(v)<100?1:0)+' kW'
 const energy=v=>n(v,Math.abs(v)<100?1:0)+' kWh'
 const people=q=>q.people===null?say('재실 미상','Occupancy unknown','在室不明'):q.people?say(`재실 ${q.people}명`,`${q.people} people`,`在室${q.people}人`):say('빈 구역','Vacant','不在')
 const policies={schedule:say('시간 예약','Schedule','時間指定'),smart:say('재실 + 일광','Occupancy + daylight','在室＋昼光'),focus:say('집중 업무','Focus work','集中作業'),meeting:say('회의','Meeting','会議'),clean:say('청소','Cleaning','清掃')}
 const floorName=f=>say(f+'층','Floor '+f,f+'階')
 const icon={
  person:'<svg viewBox="0 0 12 13" aria-hidden="true"><circle cx="6" cy="3.3" r="2.6"/><path d="M1 13C1 9.4 3 7.4 6 7.4S11 9.4 11 13Z"/></svg>',
  sun:'<svg class="sun" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.4"/><path d="M8 .8v2.4M8 12.8v2.4M.8 8h2.4M12.8 8h2.4M2.9 2.9l1.7 1.7M11.4 11.4l1.7 1.7M13.1 2.9l-1.7 1.7M4.6 11.4l-1.7 1.7"/></svg>'
 }
 // Why the model chose this output. Mirrors the branches in lighting.js.
 function why(o,q,override,lost){
  const goal={smart:80,focus:100,meeting:60}[o.mode]
  let text
  if(override)text=say(`한시 설정 ${override.level}%`,`Temporary setting ${override.level}%`,`一時設定 ${override.level}%`)
  else if(o.mode==='schedule'||(o.mode==='clean'&&q.people!==null))text=o.hour>=7&&o.hour<22?say('예약 시간 07–22시라 100%','On schedule, 07:00–22:00: 100%','指定時間 07–22時のため100%'):say('예약 시간이 아니라서 0%','Outside the schedule: 0%','指定時間外のため0%')
  else if(q.people===null)text=say('재실을 알 수 없어 소등을 보류합니다','Occupancy unknown, so the lights stay on','在室不明のため消灯を保留')
  else if(!q.people)text=say('빈 구역이라 0%','Vacant: 0%','不在のため0%')
  else if(!o.dimmable)text=say('사람이 있어 100% · 켜기/끄기 전용','Occupied: 100% · on/off only','在室のため100% · オン/オフ専用')
  else{
   const left=goal-q.daylight
   text=q.daylight?say(`목표 ${goal}% − 자연광 ${q.daylight}%p`,`Target ${goal}% − daylight ${q.daylight} pts`,`目標${goal}% − 昼光${q.daylight}ポイント`)+(left<10?say(' → 최소 10%',' → minimum 10%',' → 最小10%'):` = ${left}%`):say(`목표 ${goal}%`,`Target ${goal}%`,`目標${goal}%`)
  }
  return text+(lost?say(' · 끊긴 조명 8개는 직전 출력 유지',' · 8 offline lights unchanged',' · 通信断の8灯は直前の出力'):'')
 }
 const path=(from,to,draw)=>range(48).slice(from,to).map(j=>draw(6+12*(j%8),4+6.6*Math.floor(j/8))).join('')
 function plan(box,pick){
  box.className='plan'
  box.translate=false
  box.innerHTML='<div class="glass"></div>'+range(4).map(row=>'<div class="planRow"><p><b></b><span></span></p>'+range(5).map(col=>'<button type="button" class="cell" data-z="'+(row*5+col)+'"><b>'+zone(row*5+col)+'</b><strong></strong><svg viewBox="0 0 96 41" aria-hidden="true"><path class="lamp"/><path class="cut"/><path class="fixed" d="'+path(47,48,(x,y)=>`M${x-3} ${y}l3 -3l3 3l-3 3z`)+'"/></svg><em></em></button>').join('')+'</div>').join('')
  const rows=box.querySelectorAll('.planRow>p'),cells=box.querySelectorAll('.cell')
  box.onclick=e=>{const cell=e.target.closest('.cell');if(cell&&!cell.disabled)pick(+cell.dataset.z)}
  return (r,{selected,sunUsed,locked,badge})=>{
   rows.forEach((label,row)=>{
    const sun=r.zones[row*5].daylight
    label.children[0].textContent='ABCD'[row]+' '+[say('창가','Window side','窓側'),'','',say('안쪽','Interior','奥側')][row]
    label.children[1].textContent=sun?say(`자연광 ${sun}%p`,`Daylight ${sun} pts`,`昼光 ${sun}ポイント`)+(sunUsed?'':say(' · 반영 안 함',' · not used',' · 反映なし')):say('자연광 없음','No daylight','昼光なし')
   })
   cells.forEach((cell,i)=>{
    const q=r.zones[i],lost=i===0&&r.offline?8:0
    cell.style.setProperty('--level',q.level)
    cell.children[1].textContent=q.level+'%'
    const [lamp,cut]=cell.querySelectorAll('path')
    lamp.setAttribute('d',path(lost,47,(x,y)=>`M${x-3.4} ${y}h6.8`))
    lamp.classList.toggle('on',q.level>0)
    cut.setAttribute('d',path(0,lost,(x,y)=>`M${x-3} ${y-2.4}l6 4.8m0 -4.8l-6 4.8`))
    const dimmed=sunUsed&&q.people&&q.daylight&&q.level<100
    cell.querySelector('em').innerHTML=lost?'<span class="fault">'+say('통신 끊김','Offline','通信断')+'</span>':q.people===null?'<span class="fault">'+say('미상','Unknown','不明')+'</span>':q.people?icon.person+q.people+(dimmed?icon.sun.replace('class="sun"','class="sun" style="opacity:'+(.35+q.daylight/115).toFixed(2)+'"'):''):say('빈 구역','Vacant','不在')
    cell.setAttribute('aria-pressed',i===selected)
    cell.setAttribute('aria-label',zone(i)+', '+people(q)+', '+say('출력','output','出力')+' '+q.level+'%'+(lost?', '+say('통신 끊긴 조명 8개','8 lights offline','通信断8灯'):''))
    cell.classList.toggle('asked',badge===i)
    cell.disabled=!!locked
   })
  }
 }
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function day(box,seek){
  box.className='day'
  box.translate=false
  box.innerHTML='<div class="dayTop"><button type="button" class="dayPlay" aria-pressed="false"></button><b class="dayTime"></b><span class="dayKey"><span><i class="was"></i>'+policies.schedule+'</span><span><i class="now"></i>'+'<span class="policyKey"></span></span></span></div><div class="dayBars">'+range(24).map(()=>'<i><s></s><u></u></i>').join('')+'</div><input type="range" id="hour" min="0" max="23" step="1" value="14"><div class="dayTicks" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span></div>'
  const play=box.querySelector('.dayPlay'),time=box.querySelector('.dayTime'),bars=box.querySelector('.dayBars'),slider=box.querySelector('input')
  let timer
  slider.setAttribute('aria-label',say('시각','Time','時刻'))
  const label=()=>{play.textContent=timer?say('정지','Pause','停止'):say('하루 재생','Play day','1日を再生');play.setAttribute('aria-pressed',!!timer)}
  const pause=()=>{clearInterval(timer);timer=null;label()}
  const go=h=>{slider.value=h;seek()}
  const step=()=>box.offsetWidth&&!slider.disabled?go((+slider.value+1)%24):pause()
  play.onclick=()=>{
   if(timer){pause();return}
   timer=setInterval(step,motion.matches?1800:900);label();step()
  }
  slider.oninput=slider.onchange=seek
  bars.onclick=e=>{
   if(slider.disabled)return
   const at=bars.getBoundingClientRect()
   go(Math.min(23,Math.max(0,Math.floor(24*(e.clientX-at.left)/at.width))))
  }
  for(const event of ['pointerdown','keydown','input'])document.addEventListener(event,e=>{if(timer&&e.isTrusted&&e.target!==play)pause()},true)
  document.addEventListener('visibilitychange',pause)
  label()
  return (hours,name,locked)=>{
   box.querySelector('.policyKey').textContent=name
   const h=+slider.value,peak=Math.max(1,...hours.flat()),stamp=String(h).padStart(2,'0')+':00'
   time.textContent=stamp
   slider.disabled=play.disabled=!!locked
   if(locked&&timer)pause()
   slider.setAttribute('aria-valuetext',stamp+', '+say('시간 예약','schedule','時間指定')+' '+power(hours[h][0])+', '+name+' '+power(hours[h][1]))
   Array.from(bars.children).forEach((bar,i)=>{
    bar.className=i===h?'at':''
    bar.style.setProperty('--h0',100*hours[i][0]/peak+'%')
    bar.style.setProperty('--h1',100*hours[i][1]/peak+'%')
   })
  }
 }
 function saveDay(hours,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob(['hour,scheduled_kw,policy_hourly_mean_kw\n'+hours.map((r,i)=>[i,...r].join(',')).join('\n')],{type:'text/csv'}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 // What the selected zone is doing, repeated under the plan where the detail panel is off screen.
 const picked=(q,text)=>'<b>'+zone(q.id)+' · '+people(q)+' · '+q.level+'% · '+n(q.watts)+' W</b><span>'+text+'</span>'
 const checks=r=>'<span class="nb">'+say(`통신 끊김 ${n(r.offline)}`,`${n(r.offline)} offline`,`通信断 ${n(r.offline)}`)+'</span><span class="dot"> · </span><span class="nb">'+say(`재실 미상 ${n(r.unknown)}`,`${n(r.unknown)} unknown`,`在室不明 ${n(r.unknown)}`)+'</span>'
 // Fill a floor list once per building size, already in the page language.
 function floorList(select,count){
  if(select.options.length!==count){
   const at=Math.min(count,+select.value||1)
   select.translate=false
   if(select.ariaLabel)select.ariaLabel=say('층','Floor','階')
   select.innerHTML=range(count).map(i=>'<option value="'+(i+1)+'">'+floorName(i+1)+'</option>').join('')
   select.value=at
  }
 }
 // Power before and after a temporary setting, then the energy it adds or saves while it lasts.
 function effect(o,p,z){
  const before=Lighting.simulate(o),after=Lighting.simulate({...o,...p}),extra=(after.kwh-before.kwh)*1000
  const wh=(extra>0?'+':extra<0?'−':'')+n(Math.abs(extra))+' Wh'
  return say('구역 전력 ','Zone power ','区画電力 ')+n(before.zones[z].watts)+' → '+n(after.zones[z].watts)+' W<br>'+say(`${p.minutes}분 동안 ${wh}`,`${wh} over ${p.minutes} min`,`${p.minutes}分で${wh}`)+(o.dimmable?'':say(' · 100%로 켜짐',' · runs at 100%',' · 100%で点灯'))
 }
 window.Floor={effect,floorList,picked,checks,lang,say,n,range,zone,power,energy,people,policies,floorName,why,plan,day,saveDay}
})()
