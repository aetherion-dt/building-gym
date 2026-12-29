'use strict'
;(()=>{
 const t=say
 const dialog=document.createElement('dialog')
 dialog.id='estate'
 dialog.setAttribute('aria-labelledby','esTitle')
 dialog.translate=false
 const tag=(id,title,options='')=>`<select id="es${id}" aria-label="${title}">${options}</select>`
 const keyButton=(id,value,title)=>`<button type="button" id="es${id}" aria-label="${title}" title="${title}">${value}</button>`
 const turn=t('회전','Rotate','回転'),home=t('기본 시점','Reset','初期視点')
 const whole=t('단지','Campus','全体'),storey=t('층별 조명','Floor','フロア')
 const simulation=t('모의 운영 · 조명 20,000개','Simulation · 20,000 lights','シミュレーション・20,000灯')
 const title=t('무선조명 관제','Campus lighting','無線照明管理')
 dialog.innerHTML=`
 <div class="esShell">
  <header><div><h2 id="esTitle">${title}</h2><span>${simulation}</span></div>
   <button id="esClose">${t('점검 목록','Check list','点検一覧')} <b aria-hidden="true">×</b></button>
  </header>
  <div class="esWork">
   <section class="esVisual">
    <div class="esScene">
     <canvas id="esScene" tabindex="0" aria-label="${t('건물 또는 조명 선택','Select a building or a light','建物または照明を選択')}"></canvas>
     <div class="esTabs"><button id="esWhole">${whole}</button><button id="esFloor">${storey}</button></div>
     <span id="esEngine"></span>
     <div id="esAnchors"></div>
     <div id="esTools">
      ${keyButton('Turn','↻',turn)}${keyButton('Minus','−',t('축소','Zoom out','縮小'))}${keyButton('Plus','+',t('확대','Zoom in','拡大'))}${keyButton('Home',home,home)}
     </div>
     <div id="esKey"><i></i>${t('점등','On','点灯')}<i></i>${t('통신 끊김','Offline','通信断')}<i></i>${t('재실 미상','Unknown','在室不明')}</div>
    </div>
    <div class="esTime">
     <div class="esRead"><strong id="esClock"></strong><span id="esPower"></span>
      ${tag('Schedule',t('운영 방식','Policy','制御方法'),['smart','presence'].map(p=>'<option value="'+p+'">'+names[p]+'</option>').join(''))}
     </div>
     <div class="esTrack">
      <button id="esPlay" aria-pressed="false"></button>
      <div><svg id="esChart" role="img" viewBox="0 0 720 55" preserveAspectRatio="none"></svg>
       <input type="range" min="0" max="23" step="1" id="esHour" aria-label="${t('모의 시각','Simulated time','シミュレーション時刻')}">
       <div class="esTicks" aria-hidden="true"><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
      </div>
     </div>
     <small id="esTotal"></small>
    </div>
   </section>
   <aside class="esInfo">
    <div class="esIntro"><span id="esSummary"></span><button id="esNext">${t('다음 장애 →','Next fault →','次の障害 →')}</button></div>
    <div class="esPlace">
     ${tag('Block',t('동','Building','棟'))}${tag('Level',t('층','Floor','階'))}${tag('Zone',t('구역','Zone','区画'))}
    </div>
    <div class="esTitle"><h3 id="esName"></h3><span id="esState" role="status"></span></div>
    <p id="esReason"></p>
    <div class="esReadings">
     <div><small>${t('구역 전력','Zone power','区画の電力')}</small><b id="esWatts"></b></div>
     <div><small>${t('재실','People','在室')}</small><b id="esPeople"></b></div>
     <div><small>${t('일광 감광','Daylight cut','昼光減光')}</small><b id="esSun"></b></div>
    </div>
    <div class="esLamp">${tag('Lamp',t('조명 번호','Light number','照明番号'))}<b id="esLampText"></b></div>
    <div class="esJump">
     <button id="esJump"></button>
     <button id="esFocus" hidden>${t('구역 확대','Zoom to zone','区画を拡大')}</button>
    </div>
    <div id="esCompare">
     <small>${t('구역 복구 전 → 후 · 같은 시각','Before → after repair · same hour','同じ時刻の区画電力・復旧前 → 後')}</small>
     <strong id="esPair"></strong><div id="esDay"></div>
    </div>
    <div id="esActions">
     <button id="esAction"></button>
     <button id="esDetail">${t('상세 기록 ↗','Details ↗','点検記録 ↗')}</button>
    </div>
    <small id="esTip"></small>
   </aside>
  </div>
 </div>`
 document.body.append(dialog)
 const el=id=>$('es'+id)
 const write=(id,value)=>{if(el(id).textContent!==value)el(id).textContent=value}
 const number=i=>String(i).padStart(2,'0')
 const name=b=>t(b+'동','Block '+b,b+'棟')
 const zoneName=i=>t('구역 ','Zone ','区画 ')+number(i)
 const lampName=i=>t('조명 ','Light ','照明 ')+number(i)
 const block=el('Block'),floor=el('Level'),zone=el('Zone'),lamp=el('Lamp')
 const canvas=el('Scene'),slider=el('Hour'),policy=el('Schedule')
 const live=el('Play')
 function options(field,count,format,current){
  if(field.length!==count){
   field.replaceChildren()
   for(let i=1;i<=count;i++)field.add(new Option(format(i),i))
  }
  field.value=current
 }
 const marks={}
 for(const [b] of Estate.buildings){
  block.add(new Option(name(b),b))
  const mark=document.createElement('button')
  marks[b]=mark
  mark.onclick=()=>inspect(b)
  el('Anchors').append(mark)
 }
 let mode,historyRows,renderer,selected,point,hour,playing=0,repair,issueList,chart,loading
 const condition=()=>({cloud:$('weather').value==='cloud',missing:$('missing').value==='some',policy:policy.value})
 function refresh(){
  const input=condition()
  historyRows=Estate.history(input,campus,restored)
  historyRows.forEach(h=>h.cloud=input.cloud)
  chart=undefined
 }
 function goto(id,fixture){
  selected=id
  point=(fixture||historyRows[hour].index.get(id).failed[0]||1)-1
  repair=campus.compareRepair(id,condition())
  update()
 }
 function queue(rows){
  return Fleet.order(rows.filter(r=>Fleet.urgency(r)<3))
 }
 function inspect(b,f,z,fixture){
  const rows=historyRows[hour].rows.filter(r=>r.b===b&&(!f||r.f===f))
  const id=z?Estate.shift(b,f,z):(queue(rows)[0]||rows[0]).id
  mode='level'
  goto(id,fixture)
 }
 function label(b,x,y,d){
  const mark=marks[b],wide=mode==='blocks'
  mark.hidden=d<=0||x<10||x>el("Scene").clientWidth-10||y<0||y>el("Scene").clientHeight+12
  if(mark.hidden)return
  mark.style.left=Math.max(39,Math.min(el("Scene").clientWidth-39,x))+'px'
  mark.style.top=Math.max(wide?28:55,Math.min(el("Scene").clientHeight-41,y))+'px'
  mark.classList.toggle('esBadge',!wide)
 }
 function fillChart(){
  const scale=Math.max(1,...historyRows.flatMap(h=>[h.next,h.base]))
  const xs=i=>10+700*i/23,ys=v=>52-v*49/scale
  const path=k=>historyRows.map((h,i)=>xs(i)+','+ys(h[k])).join(' ')
  const svg=el('Chart')
  if(!chart){
   svg.innerHTML=`<polygon points="10,53 ${path('next')} 710,53" fill="var(--key)" opacity=".12"/>
    <polyline points="${path('base')}" stroke="var(--was)" fill="none" stroke-width="2" stroke-dasharray="5 4"/>
    <polyline points="${path('next')}" stroke="var(--key)" fill="none" stroke-width="2.4"/>
    <line y1="0" y2="55" stroke="var(--key)" stroke-width="1.5"/><circle r="4" fill="var(--key)"/>`
   chart=svg.querySelector('line')
   const schedule=historyRows.reduce((s,h)=>s+h.base,0)
   const consumption=historyRows.reduce((s,h)=>s+h.next,0)
   const note=t('점선은 시간 예약','Dashes show schedule','破線は時間指定')+' · '+energy(schedule)+' → '+energy(consumption)+' ('+Fleet.less(consumption,schedule)+')'
   svg.setAttribute('aria-label',note)
   write('Total',note)
  }
  chart.setAttribute('x1',xs(hour));chart.setAttribute('x2',xs(hour))
  chart.nextElementSibling.setAttribute('cx',xs(hour));chart.nextElementSibling.setAttribute('cy',ys(historyRows[hour].next))
 }
 function update(){
  const s=historyRows[hour],r=s.index.get(selected),wide=mode==='blocks'
  const z=Number(selected.slice(-2)),p=Estate.floorLayout(r).lamps[point]
  const job=assigned.has(selected),done=restored.has(selected),issue=Fleet.urgency(r)<3
  dialog.dataset.mode=mode
  dialog.dataset.night=String(hour<7||hour>=19)
  dialog.dataset.fault=String(issue)
  el('Clock').style.setProperty('--hand',(hour*30)+'deg')
  slider.value=hour
  slider.setAttribute('aria-valuetext',number(hour)+':00')
  write('Clock',number(hour)+':00')
  write('Power',t('단지 ','Campus ','全体 ')+power(s.next))
  fillChart()
  block.value=r.b
  options(floor,Estate.buildings.find(([b])=>r.b===b)[1],Floor.floorName,r.f)
  options(zone,18,zoneName,z)
  options(lamp,r.count,lampName,point+1)
  issueList=queue(s.rows)
  write('Summary',t('점검 '+issueList.length+'곳',issueList.length+' zones to check','要点検 '+issueList.length+'区画'))
  el('Next').disabled=!issueList.length
  write('Name',r.id+' · '+(r.meeting?t('회의실','Meeting room','会議室'):t('사무실','Office','オフィス')))
  write('State',done?t('복구 완료','Restored','復旧済み'):job?t('배정 완료','Assigned','割当済'):issue?t('점검 필요','Check','要点検'):Fleet.tags[3])
  write('Reason',Fleet.reason(r))
  write('Watts',n(r.after,1)+' W')
  write('People',r.people==null?t('미상','Unknown','不明'):r.people+t('명','','人'))
  write('Sun',policy.value==='smart'&&r.people?r.sun+t('%p',' pp','pt'):'—')
  write('LampText',(p.failed?t('통신 끊김','Offline','通信断')+' · ':'')+p.value+'% · '+n(p.watts,1)+' W')
  write('Pair',n(repair.hours[hour].before,1)+' → '+n(repair.hours[hour].after,1)+' W')
  write('Day',t('하루 전력량 변화 ','Energy per day ','1日の電力量差 ')+(repair.kWh>0?'+':'')+n(repair.kWh,3)+' kWh')
  write('Action',done?t('복구 취소','Undo repair','復旧を取消'):job?t('복구 적용','Apply repair','復旧を反映'):t('시설팀 배정','Assign team','設備班に割当'))
  el('Compare').hidden=el('Action').hidden=!issue&&!done
  write('Tip',t('배정과 복구는 이 페이지에서만 유지됩니다.','Assignments and repairs last until you reload.','割当と復旧はページを再読込すると消去されます。'))
  write('Jump',wide?t('이 층의 조명 200개 보기 →','Explore 200 lights →','この階の200灯 →'):t('← 단지 보기','← Campus','← 全体を見る'))
  el('Focus').hidden=!renderer?.focus
  for(const b in marks){
   const mark=marks[b]
   mark.hidden=true
   mark.textContent=wide?name(b):r.id+' · #'+number(point+1)
   mark.disabled=!wide
   if(wide)mark.setAttribute('aria-pressed',String(b===r.b))
   else mark.removeAttribute('aria-pressed')
  }
  el('Whole').setAttribute('aria-pressed',String(wide))
  el('Floor').setAttribute('aria-pressed',String(!wide))
  renderer?.show(mode,s,r,point)
 }
 function startStop(on){
  clearInterval(playing)
  playing=0
  if(on)playing=setInterval(()=>{
   hour=(hour+1)%24
   update()
  },1400)
  live.setAttribute('aria-pressed',String(on))
  write('Play',on?t('Ⅱ 정지','Ⅱ Pause','Ⅱ 停止'):t('▶ 재생','▶ Play','▶ 再生'))
 }
 el('Next').onclick=()=>{
  const i=issueList.findIndex(r=>r.id===selected)
  goto(issueList[(i+1)%issueList.length].id)
 }
 block.onchange=()=>goto((queue(historyRows[hour].rows.filter(r=>r.b===block.value))[0]||{id:Estate.shift(block.value,1,1)}).id)
 floor.onchange=()=>inspect(block.value,+floor.value)
 zone.onchange=()=>inspect(block.value,+floor.value,+zone.value)
 lamp.onchange=()=>inspect(block.value,+floor.value,+zone.value,+lamp.value)
 el('Whole').onclick=()=>{mode='blocks';update()}
 el('Floor').onclick=()=>{mode='level';update()}
 el('Jump').onclick=()=>{mode=mode==='blocks'?'level':'blocks';update()}
 policy.onchange=()=>{refresh();goto(selected,point+1)}
 el('Action').onclick=()=>{
  startStop(false)
  if(!assigned.has(selected))assigned.add(selected)
  else{
   if(restored.has(selected))restored.delete(selected)
   else restored.add(selected)
   key=''
   refresh()
  }
  goto(selected,point+1)
 }
 el('Focus').onclick=()=>{
  mode='level';update();renderer?.focus?.()
 }
 el('Turn').onclick=()=>renderer.turn()
 el('Minus').onclick=()=>renderer.zoom(1/.83)
 el('Plus').onclick=()=>renderer.zoom(.83)
 el('Home').onclick=()=>renderer.reset()
 live.onclick=()=>startStop(!playing)
 slider.oninput=()=>{startStop(false);hour=+slider.value;update()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)startStop(false)})
 function close(detail){
  if(!dialog.open)return
  startStop(false)
  dialog.close()
  if(location.hash==='#estate')window.history.replaceState(null,'',location.pathname+location.search)
  $('hour').value=hour
  pickRadio('policy',policy.value)
  if(detail){
   pickRadio('building',block.value)
   $('kind').value='all'
   $('query').value=selected
   $('filter').value='all'
   pin=null;open=page=0
  }
  draw()
  if(detail){
   $('list').querySelector('button')?.focus({preventScroll:true})
   $('audit').scrollIntoView({block:'start'})
  }
 }
 dialog.oncancel=e=>{e.preventDefault();close(false)}
 el('Close').onclick=()=>close(false)
 el('Detail').onclick=()=>close(true)
 function switchToPlan(){
  if(dialog.dataset.engine==='2d')return
  el('Tools').hidden=true
  renderer=diagram()
  dialog.dataset.engine='2d'
  write('Engine','2D')
  update()
 }
 function openDialog(){
  if(dialog.open)return
  document.querySelector('.dayPlay[aria-pressed=true]')?.click()
  dialog.showModal()
  mode='blocks'
  hour=+$('hour').value
  policy.value=chosen('policy')
  startStop(false)
  refresh()
  goto(items[page*5+open]?.id||queue(historyRows[hour].rows)[0]?.id||'A-01-01')
  dialog.scrollTop=0
  if(!loading){
   loading=import('./estate-scene.js').then(m=>{
    renderer=m.makeEstate(canvas,inspect,label)
    update()
    dialog.dataset.engine='3d'
    write('Engine','3D')
    el('Tools').hidden=false
    canvas.addEventListener('webglcontextlost',switchToPlan,{once:true})
   }).catch(switchToPlan)
  }
 }
 el('Tools').hidden=true
 new ResizeObserver(()=>{if(dialog.open)renderer?.draw()}).observe(canvas)
 $('estateOpen').onclick=openDialog
 if(location.hash==='#estate')openDialog()
 window.addEventListener('hashchange',()=>{if(location.hash==='#estate')openDialog()})
 // For browsers without WebGL, use the same selection and repair states
 // and a small schematic with one row per storey and one dot per light.
 function diagram(){
  const flat=canvas.cloneNode()
  canvas.replaceWith(flat)
  const ctx=flat.getContext('2d')
  let hits=[]
  function draw(){
   const w=flat.clientWidth,h=flat.clientHeight
   if(!w||!h)return
   flat.width=w*2;flat.height=h*2;ctx.scale(2,2)
   hits=[]
   const s=historyRows[hour]
   if(mode==='blocks'){
    const unit=(h-97)/48
    for(const [i,[b,count]] of Estate.buildings.entries()){
     const x=(i+.5)*w/3,step=w*.245/18
     for(let f=1;f<=count;f++){
      const y=h-45-unit*f
      const zones=s.floors.get(Estate.shift(b,f,1).slice(0,4)).rows
      hits.push({x:x-step*9,y,w:step*18,h:unit,args:[b,f]})
      for(const [j,r] of zones.entries()){
       ctx.fillStyle=r.failed.length?'#ee5135':r.people==null?'#ad94f3':r.level>0?'#e4bd71':'#46768a'
       ctx.fillRect(x+step*(j-9),y,step+.05,Math.max(1,unit-.85))
      }
      if(zones.some(r=>r.id===selected)){
       ctx.strokeStyle='#00ceb0';ctx.lineWidth=2
       ctx.strokeRect(x-step*9-1,y,step*18+2,unit)
      }
     }
     label(b,x,h-45-unit*count,1)
    }
   }else{
    const s0=Math.min((w-16)/54,(h-92)/27)
    const f=s.floors.get(selected.slice(0,4))
    for(const [i,r] of f.rows.entries()){
     const {x,y,lamps}=Estate.floorLayout(r)
     ctx.fillStyle=selected===r.id?'#55c9ba':r.people===null?'#ad94f3':'#567280'
     ctx.fillRect(w/2+(x-4.37)*s0,h/2-(y+4.37)*s0,s0*8.74,s0*8.74)
     for(const light of lamps){
      const cx=w/2+light.x*s0,cy=h/2-light.y*s0
      ctx.fillStyle=light.failed?'#ec4720':light.value>0?'#fff1b6':'#1e3641'
      ctx.fillRect(cx-.68*s0,cy-.3*s0,s0*1.36,s0*.6)
      hits.push({x:cx-s0,y:cy-s0,w:s0*2,h:s0*2,args:[r.b,r.f,i+1,light.index]})
      if(r.id===selected&&light.index===point+1)label(r.b,cx,cy,1)
     }
    }
   }
  }
  flat.onclick=e=>{
   const hit=hits.find(t=>e.offsetX>=t.x&&e.offsetX<t.x+t.w&&e.offsetY>=t.y&&e.offsetY<t.y+t.h)
   if(hit)inspect(...hit.args)
  }
  new ResizeObserver(draw).observe(flat)
  return {draw,show:draw}
 }
})()
