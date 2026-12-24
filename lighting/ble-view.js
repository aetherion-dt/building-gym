'use strict'
const el=id=>document.getElementById(id),{say,lang}=Floor,cv=document.querySelector('canvas'),g=cv.getContext('2d')
let room,ids,mode='normal',pos=0,index=0,frame,packet,record=null,disabled=new Set(),hits=[],paused=matchMedia('(prefers-reduced-motion: reduce)').matches
document.documentElement.lang=lang
if(lang!=='ko')document.querySelectorAll('[data-en]').forEach(e=>{e.textContent=e.dataset[lang]})
const guides={
 normal:say('파란 기기 가까이에 있는 천장 조명이 신호를 듣고 게이트웨이에 알립니다. 기기를 옮기면 듣는 조명도 바뀝니다.','Ceiling lights near the blue device hear it and report to the gateway. Move the device and other lights take over.','青い機器の近くの天井照明が信号を受け、ゲートウェイに知らせます。機器を移すと、受ける照明も変わります。'),
 left:say('인원 센서는 0명인데 기기 신호가 남아 있습니다. 두고 간 기기일 수 있어 비었다고 보지 않고, 조명도 바꾸지 않습니다.','The people sensor says 0, yet a device still sends. It may have been left behind, so the lights stay as they are.','人数センサーは0人ですが、機器の信号が残っています。置き忘れの可能性があるため無人とはみなさず、照明も変えません。'),
 stale:say('조명 셋 중 하나가 30초 넘게 보고하지 않았습니다. 나머지가 조용해도 비었다고 판단하지 않습니다.','One light in three has not reported for over 30 seconds. Silence from the others does not prove the room is empty.','3灯に1灯が30秒を超えて報告していません。ほかの照明が静かでも、無人とは判断しません。'),
 empty:say('모든 조명이 제때 보고했고 사람도 기기 신호도 없습니다. 이때만 조명을 낮추자고 제안합니다.','Every light reports on time, with no people and no device signal. Only then is dimming suggested.','すべての照明が時間どおりに報告し、人も機器の信号もありません。このときだけ照明を下げるよう提案します。')
}
const verdict={occupied:say('있음','Yes','いる'),review:say('확인 필요','Check','要確認'),unknown:say('알 수 없음','Unknown','不明'),clear:say('없음','No','いない')}
const lights=c=>say(c+'개',c+(c===1?' light':' lights'),c+'灯')
const tones=[
 {ink:'#17374d',ring:'#ffffff',floor:'#f8fbfe',side:'#94aebf',edge:'#7992a6',post:'#7397aa50',lit:'#ffe09890',dim:'#e1e8ec',off:'#cadae4aa',device:'#1463b2',heard:'#0a7f70',quiet:'#8197a7',late:'#cf5518'},
 {ink:'#eff6ff',ring:'#10202f',floor:'#24405a',side:'#16293b',edge:'#54718a',post:'#8fb0c850',lit:'#c08e1f70',dim:'#1b3145',off:'#0f2130aa',device:'#7db8ff',heard:'#5fd8bf',quiet:'#7d93a5',late:'#ff9a5c'}
]
function point(){const p=room.pts[pos];return [p[0]+.4,p[1]-.35]}
// What each receiver reports in a situation: one count of devices and one signal strength.
function reportsFor(kind){
 const [x,y]=point(),zone='R'+room.id
 return room.pts.map(([a,b],i)=>{
  const distance=Math.hypot(a-x,b-y,2.4)
  const heard=['normal','left'].includes(kind)&&distance<5.8
  return {receiver:ids[i],zone,at:kind==='stale'&&i%3===0?15:60,devices:heard?1:0,dbm:heard?Math.round(-38-23*Math.log10(distance)):null}
 })
}
const present=kind=>kind==='normal'?2:0
function update(){
 const zone='R'+room.id
 packet=record||{zone,now:60,people:present(mode),reports:reportsFor(mode).filter(r=>!disabled.has(r.receiver))}
 frame=FixtureBLE.snapshot(zone,ids,packet.now,packet.reports,packet.people)
 el('decision').textContent=verdict[frame.status]
 el('people').textContent=say('인원 센서 ','People sensor: ','センサー ')+(frame.people===null?say('미상','unknown','不明'):say(frame.people+'명',frame.people,frame.people+'人'))
 el('heard').textContent=lights(frame.heard)
 el('onTime').textContent=say(`제때 보고 ${frame.online}/${ids.length}`,`${frame.online}/${ids.length} on time`,`報告あり ${frame.online}/${ids.length}`)
 el('power').textContent=frame.hold?say('그대로','No change','そのまま'):frame.allowVacancy?'10%':'75%'
 el('powerNote').textContent=frame.hold?say('판단을 미룸','decision on hold','判断を保留'):frame.allowVacancy?say('낮춤','dimmed','下げる'):say('켜 둠','on','点灯')
 el('guide').textContent=record?say('불러온 기록입니다. 위치 정보가 없어 기기가 어디 있는지는 표시하지 않습니다.','This is your record. It holds no positions, so the device is not drawn.','読み込んだ記録です。位置の情報がないため、機器の場所は表示しません。'):disabled.size?say('일부 수신기를 껐습니다. 다시 보고할 때까지 비었다고 판단하지 않습니다.','Some receivers are off. The room is not called empty until they report again.','一部の受信機を切りました。再び報告するまで、無人とは判断しません。'):guides[mode]
 el('move').disabled=!!record||!['normal','left'].includes(mode)
 el('fault').disabled=!!record
 el('fault').textContent=disabled.has(ids[index])?say('이 수신기 켜기','Turn this on','この受信機を入れる'):say('이 수신기 끄기','Turn this off','この受信機を切る')
 el('lamp').value=ids[index]
 const n=frame.nodes[index]
 el('report').textContent=({heard:String(n.dbm).replace('-','−')+' dBm',quiet:say('기기 신호 없음','no device','機器の信号なし'),missing:say('보고 없음','no report','報告なし'),conflict:say('보고 상충','conflicting reports','報告が矛盾'),stale:say('늦은 보고','late report','報告の遅れ')})[n.state]+(n.age===null?'':say(` · ${n.age}초 전`,` · ${n.age} s ago`,` · ${n.age}秒前`))
 for(const b of el('steps').children)b.setAttribute('aria-pressed',!record&&mode===b.dataset.mode)
 el('pause').textContent=paused?say('재생','Play','再生'):say('정지','Pause','停止')
 cv.ariaLabel=[el('decision'),el('people'),el('heard'),el('onTime')].map(e=>e.textContent).join(', ')
 draw(performance.now())
}
function scene(next){
 mode=next;disabled.clear();record=null;pos=0;index=0;el('message').textContent=''
 room=bleRooms[+el('room').value];ids=room.pts.map((_,i)=>'L'+String(i+1).padStart(2,'0'))
 el('lamp').replaceChildren(...ids.map(id=>new Option(say('조명 ','Light ','照明 ')+id,id)))
 for(const b of el('steps').children)b.children[1].textContent=verdict[FixtureBLE.snapshot('R'+room.id,ids,60,reportsFor(b.dataset.mode),present(b.dataset.mode)).status]
 update()
}
function draw(ms){
 if(!room)return
 const tone=tones[document.documentElement.dataset.theme==='dark'?1:0]
 const w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio)
 if(w<1||h<1)return
 if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
 g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
 const {azimuth,elevation,scale,dx,dy}=camera.read()
 const angle=-.54-azimuth,c=Math.cos(angle),s=Math.sin(angle)
 const pitch=Math.max(.22,Math.min(1.36,Math.asin(.54)+elevation))
 const xs=room.p.map(p=>p[0]),ys=room.p.map(p=>p[1])
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2
 const radius=Math.max(...room.p.map(([x,y])=>Math.hypot(x-cx,y-cy)))
 const k=scale*Math.min((w-48)/(2*radius),(h-84)/(1.08*radius+4*.84))
 const project=([x,y],z)=>[w/2+dx+((x-cx)*c-(y-cy)*s)*k,
   h/2+dy+(((x-cx)*s+(y-cy)*c)*Math.sin(pitch)-(z-1.6)*Math.cos(pitch))*k]
 function polygon(ps,fill,stroke){g.beginPath();ps.forEach(p=>g.lineTo(...p));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}
 function dot([x,y],r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill()}
 function line(p,q,color,width=1){g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineWidth=width;g.strokeStyle=color;g.stroke()}
 function send(p,q,offset,col){
  line(p,q,col+'70',1.3)
  const u=((paused?620:ms)+offset)%1600/1600
  dot([p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u],2.6,col)
 }
 const floor=room.p.map(p=>project(p,0))
 for(let i=1;i<floor.length;i++)polygon([floor[i-1],floor[i],project(room.p[i],-.55),project(room.p[i-1],-.55)],tone.side,tone.edge)
 polygon(floor,tone.floor,tone.edge)
 const gate=[w-57,46],dev=project(point(),.5)
 hits=room.pts.map(p=>project(p,3.25))
 hits.forEach((p,i)=>{
  const lower=project(room.pts[i],0),n=frame.nodes[i]
  line(lower,p,tone.post)
  dot(lower,Math.max(3,k*.86),n.devices===null?tone.off:frame.allowVacancy?tone.dim:tone.lit)
  if(n.state==='heard'){
   if(!record)send(dev,p,i*70,tone.device)
   send(p,gate,i*90,tone.heard)
  }
 })
 if(!record&&['normal','left'].includes(mode)){dot(dev,11,tone.device+'44');dot(dev,6,tone.device)}
 hits.forEach((p,i)=>{
  const radius=Math.max(3,Math.min(9,k*.33))
  if(i===index)dot(p,radius+4,tone.ink)
  dot(p,radius+1.5,tone.ring);dot(p,radius,tone[{heard:'heard',quiet:'quiet'}[frame.nodes[i].state]??'late'])
 })
 g.fillStyle=tone.ink;g.font='600 13px system-ui';g.textAlign='center'
 g.fillText(ids[index],hits[index][0],hits[index][1]-14)
 dot(gate,6,tone.ink);g.fillText(say('게이트웨이','Gateway','ゲートウェイ'),gate[0],gate[1]-13)
}
function tick(t){if(!paused&&!document.hidden&&frame.heard)draw(t);requestAnimationFrame(tick)}
el('room').ariaLabel=say('방','Room','部屋')
el('lamp').ariaLabel=say('조명 수신기','Light receiver','照明の受信機')
el('steps').ariaLabel=say('상황','Situation','状況')
for(const [i,r] of bleRooms.entries())el('room').add(new Option(r.floor+' · R'+r.id,i))
el('room').onchange=()=>{camera.reset();scene(mode)}
el('steps').onclick=e=>{const b=e.target.closest('button');if(b)scene(b.dataset.mode)}
el('move').onclick=()=>{pos=(pos+Math.ceil(ids.length*.35))%ids.length;index=pos;update()}
el('lamp').onchange=e=>{index=e.target.selectedIndex;update()}
el('pause').onclick=()=>{paused=!paused;update()}
el('fault').onclick=()=>{const id=ids[index];if(disabled.has(id))disabled.delete(id);else disabled.add(id);update()}
const camera=window.attachOrbit(cv,{
 lang,after:el('view'),onChange:()=>draw(performance.now()),
 onPick(px,py){
   const dist=hits.map(([x,y])=>Math.hypot(x-px,y-py))
   if(Math.min(...dist)<24){index=dist.indexOf(Math.min(...dist));update()}
 }
})
el('input').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{
  if(file.size>200000)throw Error()
  const p=JSON.parse(await file.text())
  if(p.zone!=='R'+room.id||Object.keys(p).sort().join()!=='now,people,reports,zone'||!Array.isArray(p.reports)||p.reports.some(r=>Object.keys(r).sort().join()!=='at,dbm,devices,receiver,zone'))throw Error()
  const f=FixtureBLE.snapshot(p.zone,ids,p.now,p.reports,p.people)
  if(f.rejected)throw Error()
  record=p;disabled.clear();update();el('message').textContent=say('불러왔습니다. 상황을 누르면 예시로 돌아갑니다.','Loaded. Press a situation to return to the examples.','読み込みました。状況を押すと例に戻ります。')
 }catch{el('message').textContent=say('이 방의 집계 JSON이 아니어서 화면을 바꾸지 않았습니다.','This is not a record of this room, so nothing was changed.','この部屋の集計JSONではないため、画面は変えていません。')}
 finally{e.target.value=''}
}
el('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}))
 a.download='ble-'+packet.zone+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
// The all-in-one lighting page shows this page without its title and links.
if(new URLSearchParams(location.search).has('compact')&&parent!==window)el('floorPage').classList.add('compact')
new MutationObserver(()=>draw(performance.now())).observe(document.documentElement,{attributeFilter:['data-theme']})
scene('normal');new ResizeObserver(update).observe(cv);requestAnimationFrame(tick)
