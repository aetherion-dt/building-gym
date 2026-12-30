'use strict'
;(()=>{
 let gpu,requested=false
 function loadRenderer(){
  if(requested)return
  requested=true
  import('./space.js').then(mod=>{
   gpu=mod.createViewer(schedule)
   schedule()
  }).catch(()=>{gpu=null})
 }
 const stage=cv.closest('.stage'),bar=document.createElement('div')
 bar.id='roomLens'
 bar.translate=false
 bar.hidden=true
 $('inside').textContent=say('실내 3D','Room 3D','室内3D')
 const labels=[say('전체','Fit','全体'),say('창가','Window','窓側'),say('안쪽','Inner','奥')]
 bar.innerHTML='<output></output>'+labels.map((t,i)=>'<button data-lens="'+i+'">'+t+'</button>').join('')+'<button id="nextHour">+1 h</button>'
 const card=stage.closest('.sceneCard')
 const badge=document.createElement('b')
 badge.id='lampBadge';badge.setAttribute('aria-hidden','true')
 const controls=document.createElement('div')
 controls.id='lightMode';controls.hidden=true;controls.translate=false
 controls.innerHTML='<button type="button" id="dayControl" role="switch"></button><span></span><a id="dayLink"></a>'
 const dayControl=controls.querySelector('button'),watt=controls.querySelector('span')
 const cross=controls.querySelector('a')
 dayControl.onclick=()=>{
  stop()
  $('harvest').checked=!$('harvest').checked
  draft=level(current)
  sync()
 }
 dayControl.textContent=say('자연광 연동','Daylight','昼光連動')
 const meetingPath='../operations/?lang='+cameraLanguage()+'&role=desk'
 const record=new URLSearchParams(location.search).get('record')
 cross.href=meetingPath+'#meeting'
 cross.textContent=say('회의실 운영','Meeting room','会議室運用')+' ↗'
 card.append(controls)
 stage.append(bar,badge)
 const read=bar.firstChild
 read.tabIndex=0
 read.setAttribute('role','slider')
 read.setAttribute('aria-valuemin','1')
 read.setAttribute('aria-label',say('모의 등기구 위치','Simulated fixture position','模擬照明の位置'))
 read.onkeydown=e=>{
  const max=current.pts.length-1
  const index=Number(read.getAttribute('aria-valuenow'))-1
  const step={ArrowLeft:index-1,ArrowRight:index+1,ArrowUp:index+1,ArrowDown:index-1,Home:0,End:max}[e.key]
  if(step==null)return
  e.preventDefault()
  selected=Math.max(0,Math.min(max,step));schedule()
 }
 const buttons=[...bar.querySelectorAll('[data-lens]')]
 let mode=0,selected=-1,hits=[],id
 buttons.forEach((b,i)=>b.onclick=()=>{mode=i;selected=-1;home()})
 $('nextHour').ariaLabel=say('한 시간 뒤','Advance one hour','1時間進める')
 $('nextHour').onclick=()=>{$('hour').value=(hr()+1)%24;$('hour').oninput()}
 // R52 has a known window normal. Keep the astronomical sky for the model.
 function localSky(sky){
  const bearing=$('facing').value
  if(current.id!==52||bearing==='ifc')return sky
  return {...sky,az:(sky.az+(275-Number(bearing))*Math.PI/180+2*Math.PI)%(2*Math.PI)}
 }
 function fromLink(){
  if(location.hash!=='#inside')return
  const query=new URLSearchParams(location.search)
  const number=key=>/^[1-9][0-9]{0,3}$/.test(query.get(key))?Number(query.get(key)):0
  const room=lookup.get(number('space'))
  if(room){
   $('room').value=String(room.id)
   choose(room)
   const lamp=number('lamp')
   id=room.id
   mode=0
   selected=lamp<=room.pts.length?lamp-1:-1
   const time=query.get('hour')
   $('hour').value=/^(?:[01]?\d|2[0-3])$/.test(time)?Number(time):15
   $('presence').value='on'
   $('sky').value='clear'
   $('season').value='172'
   const bearing=query.get('bearing')
   $('facing').value=['0','90','180','270'].includes(bearing)?bearing:'ifc'
   $('blind').value=new Map([['45','.45'],['12','.12']]).get(query.get('shade'))||'1'
   $('harvest').checked=true
   $('hour').oninput()
  }
  $('inside').click()
  if(location.hash==='#inside')requestAnimationFrame(()=>{
   if(matchMedia('(orientation:landscape) and (min-width:600px) and (max-height:540px)').matches){
    stage.scrollIntoView({block:'start',behavior:'instant'})
   }else window.scrollTo({top:0,behavior:'instant'})
  })
 }
 window.addEventListener('hashchange',fromLink)
 window.addEventListener('load',fromLink,{once:true})
 // Both sides of a comparison share this camera, scene graph and fixture
 // order. The comparison caches the projected frames until an input changes.
 function roomScene(ctx,width,height,cam,power,i,lux,sky,focus){
  sky=localSky(sky)
  loadRenderer()
  if(gpu){
   try{
    const targets=gpu(ctx,width,height,cam,levels[current.f],current,{
     selected:i,power,lux,sky,temp:kelvin(),blind:+$('blind').value,facing:$('facing').value,focus,hour:hr()
    })
    if(targets){stage.dataset.renderer='webgl';return {targets}}
   }catch{gpu=null}
  }
  stage.dataset.renderer='canvas'
  return drawLuminaireView(ctx,width,height,cam,levels[current.f],current,'room',()=>power,i,document.documentElement.dataset.theme==='dark',null,{
   focus,lux,power,sun:sky,direct:(current.id===52||$('facing').value==='ifc')&&lux.some(Boolean)?+$('blind').value:0
  })
 }
 // Project the incoming horizontal direction into the orbit frame.
 // Arrow length encodes contribution, not distance through the window.
 function drawBeam(point,sky,lx,width,height){
  const cam=camera.read(),angle=sky.az+.32-cam.azimuth
  const pitch=Math.max(.35,Math.min(1.5,.89+cam.elevation))
  const turn=Math.atan2(Math.cos(angle)*Math.sin(pitch),-Math.sin(angle))
  const strength=Math.min(1,Math.sqrt(lx/2000))
  const len=Math.min(width*.32,height*.43,29+strength*59)
  g.save()
  g.translate(point.a,point.b)
  g.rotate(turn)
  const ribbon=g.createLinearGradient(-len,0,0,0)
  ribbon.addColorStop(0,'#ffc44a00')
  ribbon.addColorStop(1,'rgba(255,187,43,'+(.25+.6*strength)+')')
  g.fillStyle=ribbon
  g.beginPath();g.moveTo(-len,-10);g.lineTo(-6,-3);g.lineTo(-6,3);g.lineTo(-len,10);g.fill()
  g.lineJoin=g.lineCap='round'
  g.beginPath();g.moveTo(-len,0);g.lineTo(-8,0);g.moveTo(-14,-4);g.lineTo(-8,0);g.lineTo(-14,4)
  g.moveTo(4,0);g.arc(0,0,4,0,2*Math.PI)
  g.strokeStyle='#182d3dd9';g.lineWidth=4;g.stroke()
  g.strokeStyle='#ffe496';g.lineWidth=2;g.stroke()
  g.restore()
 }
 window.interior={
  roomScene,
  inspect(i){
   if(bar.hidden&&!stage.classList.contains('inside'))return
   if(Number.isInteger(i)&&current.pts[i]){
    selected=i
    schedule()
   }
  },
  get gpuReady(){return !!gpu},
  pick(x,y){
   if(bar.hidden&&!stage.classList.contains('inside'))return false
   const dist=t=>Math.min(Math.hypot(x-t.u,y-t.v),Math.hypot(x-t.a,y-t.b))
   const hit=hits.slice().sort((a,b)=>dist(a)-dist(b))[0]
   if(hit&&dist(hit)<24){selected=hit.i;schedule()}
   return true
  },
  render(active){
   stage.classList.toggle('inside',active)
   bar.hidden=controls.hidden=badge.hidden=!active
   if(!active){window.sunTrace?.(false);mode=0;selected=-1;return false}
   if(id!==current.id){id=current.id;mode=0;selected=-1}
   $('nextHour').disabled=drill
   const lux=solar(current,hr()),sky=sun(hr())
   const power=draft!==level(current)?lux.map(()=>draft):outputAt(current,hr(),$('harvest').checked)
   const enabled=$('harvest').checked,manual=edits[id]!=null||draft!==level(current)
   dayControl.setAttribute('aria-checked',String(enabled))
   dayControl.disabled=drill||manual
   const gap=(Math.round(10*watts(current,avg(outputAt(current,hr(),false,false))))-Math.round(10*watts(current,avg(power))))/10
   const modeLabel=drill?say('훈련 중','Drill','訓練'):manual?say('직접 설정','Manual','手動'):
    present(current,hr())==='lost'?say('신호 누락','Unknown','不明'):
    present(current,hr())==='off'?say('빈방','Vacant','空室'):
    say('재실','Occupied','在室')
   watt.textContent=modeLabel+' · '+fig(watts(current,avg(power)),1)+' W'+(enabled&&gap>0&&!manual?' (−'+fig(gap,1)+' W)':'')
   const distances=current.rays.map(r=>Math.min(...r.map(v=>v[0])))
   const near=distances.indexOf(Math.min(...distances)),far=distances.indexOf(Math.max(...distances))
   buttons[1].disabled=!Number.isFinite(distances[near])
   buttons[2].disabled=near===far
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',mode===i))
   const focus=mode===2?far:near,i=selected<0?focus:selected
   const sunLabel=sky.altitude>0?'☀ '+Math.round((sky.az*180/Math.PI+360)%360)+'°':say('밤','Night','夜間')
   const state=draft!==level(current)?say('예상','Preview','試行'):say('모의','Sim','模擬')
   const text=state+' R'+id+' · '+String(hr()).padStart(2,'0')+':00 · '+sunLabel+' · L'+(i+1)+'  '+fig(lux[i])+' lx · '+power[i]+'%'
   if(read.textContent!==text){
    read.textContent=text
    read.setAttribute('aria-valuemax',lux.length)
    read.setAttribute('aria-valuenow',i+1)
    read.setAttribute('aria-valuetext',text)
   }
   const beam=beamAt(current,hr(),i)
   const trace=window.sunTrace?.(true,lux,power,i,beam)
   // Only R52 shares its window and fixture numbering with the meeting scene.
   const study=trace&&current.id===52
   const params=study?'&lamp='+(i+1)+'&bearing='+$('facing').value+'&shade='+Math.round(100*$('blind').value)+
    (['0','1','2'].includes(record)?'&weather='+record:''):''
   const link=$('traceDay')
   if(link){
    link.hidden=!study
    if(study){
     const date=record==='2'?'01.18':record==='1'?'07.05':'07.01'
     const label=say('기록 비교','Archive','記録比較')+' '+date+' ↗'
     if(link.textContent!==label)link.textContent=label
     link.href=meetingPath+params+'&day=1&compare=1&hour='+hr()+'#meeting'
    }
   }
   const href=meetingPath+params+'#meeting'
   if(cross.getAttribute('href')!==href)cross.setAttribute('href',href)
   bar.hidden=!!trace
   const top=trace?.top||bar.offsetHeight+4,left=trace?.left||0,bottom=Math.max(12,h-camera.bar.offsetTop+cv.offsetTop+4)
   const ch=Math.max(65,h-top-(bottom>h*.45?50:bottom))
   g.save();g.translate(left,top);g.beginPath();g.rect(0,0,w-left,ch);g.clip()
   const scene=roomScene(g,w-left,ch,camera.read(),power,i,lux,sky,mode?current.pts[i]:null)
   if(study){
    const point=scene.targets.find(t=>t.i===i)
    if(point&&beam.lx)drawBeam(point,localSky(sky),beam.lx,w-left,ch)
   }else if(sky.altitude>0){
    // Plan direction of incoming sunlight in the rotating room frame.
    const cam=camera.read(),a=localSky(sky).az-(cam.azimuth-.32)
    const tilt=Math.sin(Math.min(1.51,Math.max(.35,.89+cam.elevation)))
    g.save();g.translate(24,24)
    g.fillStyle='#102c42e8';g.beginPath();g.arc(0,0,20,0,Math.PI*2);g.fill()
    g.rotate(Math.atan2(tilt*Math.cos(a),-Math.sin(a)))
    g.fillStyle=g.strokeStyle='#ffdc79';g.lineWidth=2
    g.beginPath();g.arc(-10,0,4,0,Math.PI*2);g.fill()
    g.beginPath();g.moveTo(-4,0);g.lineTo(13,0);g.moveTo(7,-6);g.lineTo(13,0);g.lineTo(7,6);g.stroke()
    g.restore()
   }
   g.restore()
   hits=scene.targets.map(t=>({...t,u:t.u+left,a:t.a+left,v:t.v+top,b:t.b+top}))
   const marker=hits.find(t=>t.i===i)
   badge.hidden=!marker||marker.u<left+8||marker.u>w-8||marker.v<top+5||marker.v>top+ch
   if(!badge.hidden){
    const side=study&&beam.lx?(marker.u<(left+w)/2?1:-1):0
    badge.classList.toggle('beside',!!side)
    badge.style.left=Math.max(left+43,Math.min(w-43,marker.u+side*54))+'px'
    badge.style.top=Math.max(top+1,marker.v-(side?13:35))+'px'
    badge.textContent='L'+(i+1)+' · '+power[i]+'%'
   }
   return true
  }
 }
})()
