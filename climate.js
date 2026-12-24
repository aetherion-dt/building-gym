/* Totals, wording and the day chart of the heating and cooling comparison. */
;(()=>{
 const {say,n,range}=window.Floor
 const names=[say('항상 켜 둠','Always on','常時運転'),say('사람 있을 때만','Only when occupied','在室時のみ')]
 const days=say(['월요일','화요일','수요일','목요일','금요일','토요일','일요일'],['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],['月曜','火曜','水曜','木曜','金曜','土曜','日曜'])
 const tidy=v=>+v.toFixed(1)
 const energy=v=>n(tidy(v),1)+'\u00a0kWh'
 const count=v=>say(v+'시간',v+' h',v+'時間')
 const policies=run=>[run.baseline,run.occupancy]
 const electric=row=>Math.abs(row.heat)/3
 const uncomfortable=(run,policy,i)=>run.inputs[i].occupied&&(policy.trace[i].temp<20||policy.trace[i].temp>24)
 // Every difference is taken from the rounded values on the screen, so a reader can check it.
 function totals(run){
  const [a,b]=policies(run).map(p=>({kwh:tidy(p.kWh),bad:p.discomfort}))
  const saved=tidy(a.kwh-b.kwh)
  return {a,b,saved,share:a.kwh?Math.round(100*saved/a.kwh):0,worked:run.inputs.filter(i=>i.occupied).length}
 }
 const change=share=>(share>0?'−':share<0?'+':'')+Math.abs(share)+'%'
 // Which side of the comfort range the second office misses: 0 warm, 1 cold, 2 both.
 function side(run){
  const temps=run.inputs.flatMap((_,i)=>uncomfortable(run,run.occupancy,i)?[run.occupancy.trace[i].temp]:[])
  const cold=temps.some(t=>t<20),warm=temps.some(t=>t>24)
  return cold&&warm?2:cold?1:0
 }
 // One sentence that answers the page's question for any set of conditions.
 function answer(run){
  const {a,b,share,worked}=totals(run),k=side(run),size=Math.abs(share),summer=run.climate==='summer'
  const bad=say(['덥습니다','춥습니다','덥거나 춥습니다'],['too warm','too cold','too warm or too cold'],['暑すぎます','寒すぎます','暑すぎるか寒すぎます'])[k]
  const always=a.bad===worked&&b.bad===worked
  if(!a.kwh&&!b.kwh){
   const why=run.tempMissingHours===run.inputs.length?say('온도 신호가 없으면 두 곳 모두 멈춥니다.','Without a temperature reading nothing runs:','温度信号がないと2室とも止まります。'):say('두 곳 모두 한 번도 켜지지 않았습니다.','Neither office ever switched on:','2室とも一度も動いていません。')
   return why+say(' ',' ','')+(always?say(`근무 ${worked}시간이 모두 ${bad}.`,`all ${worked} working hours are ${bad}.`,`勤務${worked}時間はすべて${bad}。`):say(`근무 ${worked}시간 중 ${b.bad}시간은 ${bad}.`,`${b.bad} of ${worked} working hours are ${bad}.`,`勤務${worked}時間のうち${b.bad}時間は${bad}。`))
  }
  if(!share&&a.bad===b.bad&&run.missingHours===run.inputs.length)return say('센서가 끊기면 빈 시간인지 알 수 없어 계속 켜 둡니다. 두 곳의 결과가 같습니다.','Without the sensor the office cannot tell it is empty and stays on. Same result.','センサーが切れると無人と分からず、運転を続けます。2室の結果は同じです。')
  if(always)return (summer?say('냉방이 약해','Too little cooling:','冷房が弱く'):say('난방이 약해','Too little heating:','暖房が弱く'))
   +say(` 두 곳 모두 근무시간 내내 ${bad}. 꺼도 ${size}%만 ${share<0?'늘어납니다':'줄어듭니다'}.`,` both offices stay ${bad}, and switching off ${share<0?'adds':'saves'} only ${size}%.`,`、2室とも勤務時間ずっと${bad}。止めても${size}%しか${share<0?'増えません':'減りません'}。`)
  const saving=share<0?say(`빈 시간에 끄면 전력을 ${size}% 더 씁니다.`,`Switching off when empty uses ${size}% more`,`無人のとき止めると${size}%増え`)
   :share?say(`빈 시간에 끄면 전력을 ${size}% 덜 씁니다.`,`Switching off when empty saves ${size}%`,`無人のとき止めると電力は${size}%減り`):say('빈 시간에 꺼도 전력량은 같습니다.','Switching off when empty saves nothing','無人のとき止めても電力は変わらず')
  return saving+(!a.bad&&!b.bad?say(' 근무시간에는 두 곳 모두 쾌적합니다.',', and both offices stay comfortable.','、勤務時間は2室とも快適です。')
   :!a.bad?say(` 대신 근무 ${worked}시간 중 ${b.bad}시간은 ${bad}.`,`, but ${b.bad} of ${worked} working hours are ${bad}.`,`、勤務${worked}時間のうち${b.bad}時間は${bad}。`)
   :a.bad===b.bad?say(` 불편한 시간은 두 곳 모두 ${b.bad}시간입니다.`,`. Both offices have ${b.bad} uncomfortable hours.`,`、不快な時間は2室とも${b.bad}時間です。`)
   :say(` 불편은 ${a.bad}시간에서 ${b.bad}시간으로 ${b.bad>a.bad?'늡니다':'줍니다'}.`,`, and uncomfortable hours go from ${a.bad} to ${b.bad}.`,`、不快な時間は${a.bad}時間から${b.bad}時間に${b.bad>a.bad?'増えます':'減ります'}。`))
 }
 // The two offices at one hour of the week.
 function moment(run,i){
  const {outdoor,occupied,reading,tempMissing}=run.inputs[i]
  return {
   title:days[Math.floor(i/24)]+' '+String(i%24).padStart(2,'0')+':00',
   place:[occupied?say('근무 중','Occupied','在室中'):say('빈 사무실','Empty','無人'),say('바깥 ','outside ','外気 ')+n(outdoor)+'\u00a0°C',
    reading===null&&tempMissing?say('두 신호 모두 없음','no signals','両信号なし'):reading===null?say('재실 신호 없음','sensor lost','在室信号なし'):tempMissing?say('온도 신호 없음','no temperature','温度信号なし'):''].filter(Boolean).join(' · '),
   rooms:policies(run).map(({trace})=>{
    const row=trace[i],mode=row.heat<0?say('냉방','Cooling','冷房'):row.heat>0?say('난방','Heating','暖房'):say('꺼짐','Off','停止')
    return mode+(row.heat?' '+n(electric(row),1)+'\u00a0kW':'')+' · '+n(row.temp,1)+'\u00a0°C'
   })
  }
 }
 function chart(run,day,hour,w,h){
  const u=w/24,from=24*day,floor=Math.round(h*.7),rows=policies(run).map(p=>p.trace)
  const temps=rows.flat().map(r=>r.temp),low=Math.min(19,Math.floor(Math.min(...temps))),high=Math.max(25,Math.ceil(Math.max(...temps)))
  const y=t=>14+(floor-14)*(high-t)/(high-low),peak=Math.max(.1,...rows.flat().map(electric))
  const hours=range(24),worked=hours.filter(j=>run.inputs[from+j].occupied)
  const word=(x,at,text,cls='')=>`<text x="${x}" y="${at}" class="${cls}">${text}</text>`
  let s=`<rect class="at" x="${hour*u}" width="${u}" height="${h}" rx="4"/>`
  for(const t of [20,24])s+=`<path class="grid" d="M0 ${y(t)}H${w}"/>`
  if(worked.length){
   const x=worked[0]*u,upper=run.climate==='winter'
   s+=`<rect class="work" x="${x}" y="${y(24)}" width="${worked.length*u}" height="${y(20)-y(24)}"/>`+word(x+6,upper?y(24)+15:y(20)-6,w<300?say('쾌적 범위','Comfort range','快適範囲'):say('근무시간 쾌적 범위','Comfort range at work','勤務時間の快適範囲'))
  }else s+=word(w/2,y(22)+4,say('주말 · 하루 종일 빈 사무실','Weekend · empty all day','週末 · 終日無人'),'mid')
  hours.forEach(j=>{
   const {reading,tempMissing}=run.inputs[from+j]
   if(reading===null||tempMissing)s+=`<rect class="lost" x="${j*u}" width="${u+.3}" height="7"/>`
   rows.forEach((trace,k)=>{
    const tall=(h-floor-22)*electric(trace[from+j])/peak
    s+=`<rect class="p${k}" x="${(j+(k?.52:.14))*u}" y="${h-tall}" width="${u*.34}" height="${tall}"/>`
   })
  })
  s+=word(2,floor+17,say('시간별 전력','Power by the hour','時間ごとの電力'))
  rows.forEach((trace,k)=>{s+=`<polyline class="t${k}" points="${hours.map(j=>((j+.5)*u).toFixed(1)+','+y(trace[from+j].temp).toFixed(1)).join(' ')}"/>`})
  policies(run).forEach(policy=>hours.forEach(j=>{
   if(uncomfortable(run,policy,from+j))s+=`<circle class="miss" cx="${((j+.5)*u).toFixed(1)}" cy="${y(policy.trace[from+j].temp).toFixed(1)}" r="4"/>`
  }))
  const lost=hours.find(j=>run.inputs[from+j].reading===null||run.inputs[from+j].tempMissing)
  if(lost!==undefined)s+=word(Math.max(52,Math.min(lost*u+2,w-90)),20,say('신호 끊김','Signal lost','信号断'),'axis')
  return s+[20,24].map(t=>word(2,y(t)-4,t+'\u00a0°C','axis')).join('')
 }
 // One small pair of bars per day: the whole week at a glance.
 const week=run=>range(7).map(day=>policies(run).map((policy,k)=>({
  kwh:tidy(policy.trace.slice(24*day,24*day+24).reduce((sum,row)=>sum+electric(row),0)),
  bad:range(24).filter(j=>uncomfortable(run,policy,24*day+j)).length
 })))
 window.Climate={names,days,energy,count,totals,change,answer,moment,chart,week}
})()
