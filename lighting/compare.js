
// Compare the same IFC room in two lighting states with one projection.
// The draggable divider changes neither the room nor the daylight controller.
;(()=>{
 const stage=cv.parentElement,card=stage.closest('.sceneCard')
 const bar=document.createElement('div')
 bar.id='lightCompare';bar.setAttribute('translate','no')
 bar.innerHTML=`<button id="reveal" aria-pressed="false"><svg width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="1" y="3" width="16" height="12" rx="2"/><path d="M9 0v18M3 6h3m-3 3h3m-3 3h3"/></svg><span></span></button>
 <span id="compareHint"></span><button id="maxGap" hidden></button>`
 card.insertBefore(bar,stage)
 const stripe=document.createElement('div')
 stripe.id='fixtureBand';stripe.hidden=true;stripe.setAttribute('translate','no')
 stripe.innerHTML=`<div><small></small><b id="fullLight"></b></div><div><small id="gapRoom"></small><b id="lightGap"></b></div><div><small id="lightState"></small><b id="adaptLight"></b></div>`
 stage.append(stripe)
 const grip=document.createElement('button')
 grip.id='lightSplit';grip.hidden=true;grip.setAttribute('role','slider');grip.setAttribute('aria-valuemin',0);grip.setAttribute('aria-valuemax',100)
 grip.setAttribute('aria-label',say('조명 비교 경계','Lighting comparison divider','照明比較の境界'))
 grip.innerHTML='<svg width="26" height="18" viewBox="0 0 26 18" stroke="currentColor" stroke-width="2" fill="none" aria-hidden="true"><path d="M8 4l-5 5 5 5M18 4l5 5-5 5"/></svg>'
 stage.append(grip)
 stripe.querySelector('small').textContent=say('연동 전','Daylight off','連動前')
 const reveal=$('reveal'),best=$('maxGap'),hint=$('compareHint')
 reveal.setAttribute('aria-describedby','compareHint')
 best.textContent=say('최대 차이','Peak gap','最大差')
 best.title=say('현재 재실 조건에서 자동 감광 효과가 가장 큰 시각','Hour of greatest automatic dimming for this occupancy','この在室条件で自動調光の効果が最大になる時刻')
 let linked=false,open=false,split=50,hits=[],probe=-1,lastRoom=null,drag=null,models
 let revealFrame=0
 function endTransition(){
  cancelAnimationFrame(revealFrame)
  revealFrame=0
 }
 function revealHalf(){
  if(!linked||matchMedia('(prefers-reduced-motion: reduce)').matches){cut(50);return}
  const start=performance.now()
  function step(now){
   const progress=Math.min(1,Math.max(0,(now-start)/230))
   cut(50*(1-(1-progress)**3))
   revealFrame=progress<1?requestAnimationFrame(step):0
  }
  step(start)
 }
 function cut(v){
  split=Math.round(Math.max(0,Math.min(100,v)))
  if(!linked)grip.style.left='clamp(22px,'+split+'%,100% - 22px)'
  grip.setAttribute('aria-valuenow',split)
  grip.setAttribute('aria-valuetext',say('연동 전 ','Before ','連動前 ')+split+'%')
  schedule()
 }
 function toggle(on){
  endTransition()
  const keep=on?view==='inside':linked
  linked=on&&keep
  open=on;probe=-1;models=null
  if(location.protocol!=='file:'&&(!location.hash||location.hash==='#compare')){
   const link=new URL(location.href)
   link.hash=on?'compare':''
   history.replaceState(null,'',link)
  }
  if(on&&sunMap)$('mapMode').click()
  card.classList.toggle('divided',on&&!linked)
  card.classList.toggle('linkedSplit',linked)
  grip.hidden=best.hidden=!on;stripe.hidden=!on||linked
  reveal.setAttribute('aria-pressed',String(on))
  reveal.querySelector('span').textContent=on?say('비교 닫기','Close split','比較を閉じる'):say('조명 비교','Compare lights','照明比較')
  hint.textContent=on?say('경계선을 끌거나 조명을 누르세요','Drag the line or tap a light','線を動かすか照明を選択'):say('밝기를 낮추기 전후의 전력을 비교해 보세요','See how dimming changes power in this room','この部屋の調光前後の電力を比較')
  if(on){stop();revealHalf();if(!linked)camera.reset();camera.enable(true)}
  else if(!keep&&lastRoom!==null)home()
  schedule()
 }
 reveal.onclick=()=>toggle(!open)
 for(const e of [...document.querySelectorAll('#views button'),$('mapMode'),$('startWalk'),$('daylightOpen')])
  e.addEventListener('click',()=>{if(open)toggle(false)},true)
 grip.onpointerdown=e=>{endTransition();drag=e.pointerId;grip.setPointerCapture(drag)}
 grip.onpointermove=e=>{
  if(drag!==e.pointerId)return
  const b=cv.getBoundingClientRect()
  cut(100*(e.clientX-b.left-(linked?grip.origin:0))/(linked?grip.span:b.width))
 }
 grip.onlostpointercapture=()=>{drag=null}
 grip.onkeydown=e=>{
  const v={ArrowRight:split+5,ArrowLeft:split-5,Home:0,End:100}[e.key]
  if(v!=null){e.preventDefault();endTransition();cut(v)}
 }
 best.onclick=()=>{
  if(best.disabled)return
  const room=current
  const ranks=range24.map(i=>({i,gap:avg(outputAt(room,i,false,false,dayState(i)))-avg(outputAt(room,i,true,false,dayState(i)))}))
  const peak=ranks.sort((a,b)=>b.gap-a.gap)[0]
  if(peak.gap<=0){
   hint.textContent=say('현재 조건에서는 차이가 없습니다','No difference under these settings','この条件では差がありません')
   return
  }
  stop();$('hour').value=peak.i
  endTransition();probe=-1;cut(50);choose(room)
 }
 function show(){
  if(lastRoom!==current.id){probe=-1;lastRoom=current.id;models=null}
  const edited=edits[current.id]!=null,preview=level(current)!==draft
  const a=outputAt(current,hr(),false,false)
  const b=preview?current.pts.map(()=>draft):outputAt(current,hr(),$('harvest').checked)
  const before=watts(current,avg(a)),after=watts(current,avg(b))
  const diff=(Math.round(10*before)-Math.round(10*after))/10
  const off=drill||edited||preview||!$('harvest').checked
  best.disabled=off||['off','lost'].includes($('presence').value)||!current.rays.some(r=>r.length)
  $('gapRoom').textContent=say('모의 ','Sim ','模擬 ')+'R'+current.id+' · '+$('hh').textContent
  $('fullLight').textContent=fig(before,1)+' W'
  $('lightState').textContent=drill?say('훈련','Held','訓練'):preview?say('미리보기','Preview','試行'):edited?say('수동','Manual','手動'):!$('harvest').checked?say('연동 끔','Disabled','連動オフ'):say('자동 감광','Auto dim','自動調光')
  $('adaptLight').textContent=fig(after,1)+' W'
  $('lightGap').textContent=(diff>0?'−':diff<0?'+':'')+fig(Math.abs(diff),1)+' W'
  $('lightGap').classList.toggle('extra',diff<0)
  if(!linked)hint.textContent=probe<0?say('경계선을 끌거나 조명을 누르세요','Drag the line or tap a light','線を動かすか照明を選択'):'#'+(probe+1)+' · '+luxText(solar(current,hr())[probe])+' · '+a[probe]+' → '+b[probe]+'%'
  return [a,b]
 }
 window.fixtureCompare={
  get active(){return open},
  pick(x,y){
   const pick=fixtureAt(hits,x,y)
   if(pick===null)return
   probe=pick
   schedule()
  },
  paint(g,w,h,cam,ratio,room=null){
   if(room){probe=room.index;lastRoom=current.id}
   const vals=show(),dark=document.documentElement.dataset.theme==='dark'
   const start=room?0:stripe.offsetHeight,end=room?0:54,ch=h-start-end
   if(ch<36)return
   const lux=solar(current,hr()),sky=sun(hr())
   const key=JSON.stringify([current.id,cam,w,h,ch,ratio,room?.focus,probe,dark,vals,hr(),sky,lux,kelvin(),
    $('facing').value,$('blind').value,window.interior?.gpuReady])
   // Before a visitor picks a fixture, mark the largest output change.
   const delta=vals[0].map((x,i)=>Math.abs(x-vals[1][i]))
   const point=probe<0?delta.indexOf(Math.max(...delta)):probe
   if(models?.key!==key){
    models={key,views:vals.map(values=>{
     const c=document.createElement('canvas')
     c.width=Math.round(w*ratio);c.height=Math.round(ch*ratio)
     const ctx=c.getContext('2d');ctx.scale(ratio,ratio)
     const scene=window.interior?.roomScene(ctx,w,ch,cam,values,point,lux,sky,room?.focus??null)??
      drawLuminaireView(ctx,w,ch,cam,levels[current.f],current,'room',()=>values,point,dark)
     hits=scene.targets.map(p=>({...p,v:p.v+start,b:p.b+start}))
     return c
    })}
   }
   if(room){
    grip.origin=room.left;grip.span=w
    grip.style.left=(room.left+Math.max(22,Math.min(w-22,w*split/100)))+'px'
    const reading='L'+(point+1)+' '+say('연동 전','Before','連動前')+' '+vals[0][point]+'% → '+vals[1][point]+'%\n'+say('방 전체 ','Room ','室内合計 ')+$('fullLight').textContent+' → '+$('adaptLight').textContent
    if(hint.textContent!==reading)hint.textContent=reading
   }
   const mid=Math.round(w*split/100)
   g.save();g.beginPath();g.rect(0,start,mid,ch);g.clip()
   g.drawImage(models.views[0],0,start,w,ch);g.restore()
   g.save();g.beginPath();g.rect(mid,start,w-mid,ch);g.clip()
   g.drawImage(models.views[1],0,start,w,ch);g.restore()
   g.fillStyle='#09293c66';g.fillRect(mid-2,start,4,ch)
   g.fillStyle='#fff';g.fillRect(mid-1,start,2,ch)
   grip.style.top=(room?room.top+ch-23:start+ch*.52)+'px'
   return {targets:hits}
  }
 }
 toggle(location.hash==='#compare')
})()
