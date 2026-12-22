'use strict'
const el=id=>document.getElementById(id),cv=document.querySelector('canvas'),g=cv.getContext('2d')
let room,ids,mode='normal',pos=0,index=0,frame,packet,record=null,disabled=new Set(),hits=[],paused=matchMedia('(prefers-reduced-motion: reduce)').matches
const guides={normal:'파란 기기에서 가까운 천장 조명이 신호를 듣고, 집계값을 게이트웨이에 보냅니다. 기기를 옮겨 보세요.',left:'인원 센서는 0명이지만 기기 신호가 남았습니다. 자동 소등과 예약 해제를 보류합니다.',stale:'일부 조명이 30초 넘게 보고하지 않았습니다. 다른 수신기가 조용해도 공실로 확정하지 않습니다.',empty:'모든 수신기가 정상이고 인원과 신호가 모두 0이면 조도를 낮추도록 제안합니다.'}
const colors={heard:'#008577',quiet:'#8197a7',missing:'#db631d',stale:'#db631d',conflict:'#db631d'}
function point(){const p=room.pts[pos];return [p[0]+.4,p[1]-.35]}
function update(){
 const [x,y]=point(),zone='R'+room.id
 const reports=room.pts.map(([a,b],i)=>{
  const distance=Math.hypot(a-x,b-y,2.4)
  const heard=['normal','left'].includes(mode)&&distance<5.8
  return {receiver:ids[i],zone,at:mode==='stale'&&i%3===0?15:60,devices:heard?1:0,dbm:heard?Math.round(-38-23*Math.log10(distance)):null}
 }).filter(r=>!disabled.has(r.receiver))
 packet=record||{zone,now:60,people:mode==='normal'?2:0,reports}
 frame=FixtureBLE.snapshot(zone,ids,packet.now,packet.reports,packet.people)
 el('online').textContent=frame.online+'/'+ids.length
 el('people').textContent=frame.people===null?'미상':frame.people+'명'
 el('power').textContent=frame.hold?'유지':frame.allowVacancy?'10%':'75%'
 el('decision').textContent=FixtureBLE.text[frame.status]+' · 감지 '+frame.heard+'등'
 el('guide').textContent=record?'기록 재생 · 위치 정보가 없는 집계입니다. 실제 기기 경로는 표시하지 않습니다.':disabled.size?'수신기 일부가 꺼졌습니다. 퇴실 후에도 정상 보고가 돌아올 때까지 공실 판단을 보류합니다.':guides[mode]
 el('move').disabled=!!record||!['normal','left'].includes(mode)
 el('fault').disabled=!!record
 el('fault').textContent=disabled.has(ids[index])?'이 수신기 복구':'이 수신기 끄기'
 el('lamp').value=ids[index]
 const n=frame.nodes[index]
 el('detail').textContent=({heard:n.dbm+' dBm',quiet:'기기 신호 없음',missing:'보고 없음',conflict:'상충',stale:'지연'})[n.state]+(n.age===null?'':' · '+n.age+'초 전')
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',!record&&mode===b.dataset.mode)
 el('pause').textContent=paused?'재생 ▷':'정지 Ⅱ'
 draw(performance.now())
}
function scene(next){
 mode=next;disabled.clear();record=null;pos=0;index=0;el('message').textContent=''
 room=bleRooms[+el('room').value];ids=room.pts.map((_,i)=>'L'+String(i+1).padStart(2,'0'))
 el('lamp').replaceChildren(...ids.map(id=>new Option('조명 '+id,id)));update()
}
function draw(ms){
 if(!room)return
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
 for(let i=1;i<floor.length;i++)polygon([floor[i-1],floor[i],project(room.p[i],-.55),project(room.p[i-1],-.55)],'#94aebf','#7992a6')
 polygon(floor,'#f8fbfe','#7a9aac')
 const gate=[w-57,46],dev=project(point(),.5)
 hits=room.pts.map(p=>project(p,3.25))
 hits.forEach((p,i)=>{
  const lower=project(room.pts[i],0),n=frame.nodes[i]
  line(lower,p,'#7397aa50')
  dot(lower,Math.max(3,k*.86),n.devices===null?'#cadae4aa':frame.allowVacancy?'#e7edf0':'#ffe09890')
  if(n.state==='heard'){
   if(!record)send(dev,p,i*70,'#1463b2')
   send(p,gate,i*90,'#008273')
  }
 })
 if(!record&&['normal','left'].includes(mode)){dot(dev,10,'#1f68bc44');dot(dev,5,'#155aac')}
 hits.forEach((p,i)=>{
  const radius=Math.max(3,Math.min(9,k*.33))
  if(i===index)dot(p,radius+4,'#132f48')
  dot(p,radius+1.5,'#fff');dot(p,radius,colors[frame.nodes[i].state])
 })
 g.fillStyle='#17374d';g.font='bold 12px system-ui';g.textAlign='center'
 g.fillText(ids[index],hits[index][0],hits[index][1]-14)
 dot(gate,6,'#133f50');g.fillText('게이트웨이',gate[0],gate[1]-12)
}
function tick(t){if(!paused&&!document.hidden&&frame.heard)draw(t);requestAnimationFrame(tick)}
for(const [i,r] of bleRooms.entries())el('room').add(new Option(r.floor+' · R'+r.id,i))
el('room').onchange=()=>{camera.reset();scene(mode)}
el('steps').onclick=e=>{if(e.target.dataset.mode)scene(e.target.dataset.mode)}
el('move').onclick=()=>{pos=(pos+Math.ceil(ids.length*.35))%ids.length;index=pos;update()}
el('lamp').onchange=e=>{index=e.target.selectedIndex;update()}

el('pause').onclick=()=>{paused=!paused;update()}
el('fault').onclick=()=>{const id=ids[index];if(disabled.has(id))disabled.delete(id);else disabled.add(id);update()}
function cameraLanguage(){
 const query=w=>new URLSearchParams(w.location.search).get('lang')||w.labLocale?.lang
 try{return query(window)||query(parent)||document.documentElement.lang}
 catch{return query(window)||document.documentElement.lang}
}
const camera=window.attachOrbit(cv,{
 lang:cameraLanguage(),after:el('view'),onChange:()=>draw(performance.now()),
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
  record=p;disabled.clear();update();el('message').textContent='불러왔습니다. 시나리오를 누르면 예시로 복귀합니다.'
 }catch{el('message').textContent='현재 방과 일치하는 집계 JSON을 선택하세요. 기존 화면을 유지합니다.'}
 finally{e.target.value=''}
}
el('save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(packet,null,2)],{type:'application/json'}))
 a.download='ble-'+packet.zone+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
scene('normal');new ResizeObserver(update).observe(cv);requestAnimationFrame(tick)
