'use strict'
;(()=>{
 const $=s=>document.getElementById(s)
 const url=new URL(location.href),p=url.searchParams
 const S=officeStudy
 const codes=['ko','en','ja']
 let lang=[p.get('lang'),...Array.from(navigator.languages||[navigator.language],s=>s.slice(0,2)),'en'].find(l=>codes.includes(l))
 const t=(k,...args)=>officeCopy[k][codes.indexOf(lang)].replace(/\{(\d+)\}/g,(_,i)=>args[i])
 const put=(id,msg)=>{if($(id).textContent!==msg)$(id).textContent=msg}
 function hint(id,text){$(id).setAttribute('aria-label',text);$(id).title=text}
 const press=(el,yes)=>el.setAttribute('aria-pressed',String(yes))
 const dark=()=>document.documentElement.dataset.theme==='dark'
 let {day,room,at,all}=S.selection(p),lo,hi,timer=0,top,ok
 const sample=(i,id=room)=>S.read(officeReadings,day,id,i)
 const current=()=>S.chapters.find(c=>c.room===room&&c.day===day)
 function range(){
   const c=current()
   if(all){lo=0;hi=143}
   else if(c&&at>=S.index(c.from)&&at<=S.index(c.end)){lo=S.index(c.from);hi=S.index(c.end)}
   else {lo=Math.max(0,Math.min(131,at-6));hi=lo+12}
 }
 function viewMode(isPlan,canOrbit){
   top=isPlan;ok=canOrbit
   $('swap').hidden=$('reset').hidden=!ok
   put('swap',top?'3D':t('plan'))
   hint('picture',top?t('plan'):t('model'))
   $('picture').tabIndex=top?-1:0
 }
 const layers=['lamp','air','count','solar','off']
 const preferred=()=>room==='B'&&day===S.dates[0]?'solar':'lamp'
 let manual=layers.includes(p.get('layer'))?p.get('layer'):null
 const view=officeView(viewMode)
 for(const [i,c] of S.chapters.entries()){
   const button=document.createElement('button')
   button.innerHTML='<b>'+c.room+'</b><span></span>'
   button.onclick=()=>{
     stop()
     manual=null;day=c.day;at=S.index(c.at);room=c.room;all=false
     range();paint()
   }
   $('stories').append(button)
 }
 function choose(id,date){
   stop();room=id;day=date
   range()
   paint()
 }
 for(const id of S.codes){
   const b=document.createElement('button')
   b.innerHTML='<b>'+id+'</b><span></span>'
   b.onclick=()=>choose(id,day)
   $('rooms').append(b)
 }
 for(let i=0;i<3;i++){
   const b=document.createElement('button')
   b.onclick=()=>jump(+b.value)
   $('marks').append(b)
 }
 function translate(){
   $('lang').value=lang;document.documentElement.lang=lang
   document.title=t('title')+' · Building Gym'
   for(const el of document.querySelectorAll('[data-text]'))el.textContent=t(el.dataset.text)
   for(const id of ['rooms','reset','plus','minus','right','left','close','prev','next','pace'])hint(id,t(id))
   hint('theme',t(dark()?'lightTheme':'dark'))
   hint('layer',t('layer'));hint('pickDay',t('date'));hint('slider',t('time'));hint('stories',t('scenes'))
   S.chapters.forEach((c,i)=>{
     const b=$('stories').children[i]
     b.children[1].textContent=t('chapter'+i)
     b.title=t('room',c.room)+' · '+c.day+' · '+S.time(S.index(c.at))
   })
   $('back').href='../index.html?role=desk&lang='+lang
   $('desk').href='../../lighting/workplane/?lang='+lang
   viewMode(top,ok)
 }
 function syncLink(){
   for(const [k,v]of Object.entries({room,day,at:S.time(at),lang,range:all?'day':'event'}))p.set(k,v)
   if(manual)p.set('layer',manual);else p.delete('layer')
   if(location.href!==url.href){
     try{history.replaceState(null,'',url.href)}catch{}
   }
 }
 function chart(){
   const canvas=$('chart'),ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight
   const r=Math.min(2,window.devicePixelRatio||1),a=dark()
   if(w<10||h<10)return
   if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)}
   ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h)
   const colors=a?['#c8b6ff','#f9af69','#60ddcb']:['#7153ad','#b7520b','#007c72']
   const x=i=>8+(w-16)*(i-lo)/(hi-lo)
   const inc=(w-16)/(hi-lo)
   const rows=Array.from({length:hi-lo+1},(_,i)=>sample(i+lo))
   const maxLux=Math.max(100,100*Math.ceil(Math.max(...rows.map(s=>s.lux))/100))
   const line=(x1,y1,x2,y2,color,size=1)=>{ctx.lineWidth=size;ctx.strokeStyle=color;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
   for(let k=0;k<5;k++)line(x(lo)+k*(w-16)/4,2,x(lo)+k*(w-16)/4,h-4,a?'#2c3f53':'#e1e9f1')
   const scales=[1,100,maxLux]
   const values=rows.map(s=>[s.on,s.setting,s.lux])
   for(let k=0;k<3;k++){
     const y=i=>(k+.83-.64*values[i][k]/scales[k])*h/3
     ctx.save()
     line(8,(k+.85)*h/3,w-8,(k+.85)*h/3,a?'#425367':'#dbe3eb')
     ctx.beginPath()
     ctx.moveTo(x(lo),y(0))
     for(let j=1;j<rows.length;j++){
       if(k<2)ctx.lineTo(x(lo+j),y(j-1))
       ctx.lineTo(x(lo+j),y(j))
     }
     ctx.strokeStyle=colors[k];ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.stroke()
     ctx.lineTo(x(hi),(k+.85)*h/3);ctx.lineTo(x(lo),(k+.85)*h/3)
     ctx.fillStyle=colors[k];ctx.globalAlpha=.095;ctx.fill();ctx.restore()
     if(inc>12)for(let j=0;j<rows.length;j++){
       ctx.fillStyle=colors[k];ctx.beginPath();ctx.arc(x(lo+j),y(j),2.2,0,2*Math.PI);ctx.fill()
     }
   }
   line(x(at),1,x(at),h-2,a?'#f3faff':'#223749',1.5)
   for(let k=0;k<3;k++){
     const y=(k+.83-.64*values[at-lo][k]/scales[k])*h/3
     ctx.fillStyle=colors[k];ctx.strokeStyle=a?'#122233':'#fff';ctx.lineWidth=1.8
     ctx.beginPath();ctx.arc(x(at),y,4.6,0,2*Math.PI);ctx.fill();ctx.stroke()
   }
 }
 function transport(){
   put('glyph',timer?'Ⅱ':'▶')
   put('state',t(timer?'pause':at===hi?'replay':'play'))
   $('prev').disabled=at<=lo;$('next').disabled=at>=hi
   press($('play'),!!timer)
 }
 function paint(move=false){
   const c=current(),d=sample(at),g=S.rooms[room]
   const valid=c&&at>=S.index(c.from)&&at<=S.index(c.end)
   $('pickDay').value=day
   S.chapters.forEach((it,i)=>press($('stories').children[i],valid&&c===it))
   put('roomTitle',t('room',room)+' · '+t(g.west.length?g.north.length?'wn':'w':'n'))
   put('size',g.w+' × '+g.d+' m')
   put('west',Math.round(d.solar)+' W/m²')
   put('co2',d.co2+' ppm');put('temp',d.temp.toFixed(1)+' °C');put('people',t('count',d.count))
   for(const [i,k]of S.codes.entries()){
     const b=$('rooms').children[i],v=sample(at,k),s=Math.round(v.lux)+' lx'
     b.children[1].textContent=s
     b.setAttribute('aria-label',t('room',k)+' · '+s+' · '+t('count',v.count))
     press(b,k===room)
   }
   put('clock',S.time(at));put('range',t(all?'part':'day'))
   put('switch',t(d.on?'on':'off'));put('setting',d.setting+'%');put('lux',Math.round(d.lux)+' lx')
   const flag=d.mismatch?t(d.on?'gapOn':'gapOff',d.setting):t(d.on?'sameOn':'sameOff',d.on?d.setting:Math.round(d.lux))
   put('reading',flag);$('reading').classList.toggle('attention',d.mismatch)
   put('guide',t(valid?'key':'free'))
   const points=(valid&&c.marks.every(m=>S.index(m)>=lo&&S.index(m)<=hi))?c.marks.map(S.index):[lo,Math.floor((lo+hi)/2),hi]
   points.forEach((i,k)=>{
     const b=$('marks').children[k];b.value=i;b.textContent=S.time(i);press(b,at===i)
   })
   put('note',valid?t('finding'+S.chapters.indexOf(c)):t('compare'))
   put('position',(at-lo+1)+' / '+(hi-lo+1))
   const slider=$('slider')
   slider.min=lo;slider.max=hi;slider.value=at
   slider.setAttribute('aria-valuetext',t('at',S.time(at),t('room',room),t(d.on?'on':'off'),d.setting,Math.round(d.lux)))
   const ticks=$('ticks')
   ticks.firstElementChild.textContent=S.time(lo)
   ticks.lastElementChild.textContent=S.time(hi)
   if(!timer)syncLink()
   const k=manual||preferred()
   $('layer').value=k
   const title={lamp:'set',count:'diagram',air:'climate',solar:'facade'}
   const values={lamp:d.setting+'%',count:t('count',d.count),air:d.co2+' ppm · '+d.temp.toFixed(1)+' °C',solar:Math.round(d.solar)+' W/m²'}
   if(k!=='off'){
     $('label').firstElementChild.textContent=t(title[k])
     $('label').lastElementChild.textContent=values[k]
   }
   $('scene').dataset.layer=k
   view.sync(g,d,move,k);transport();chart()
 }
 function stop(){
   clearInterval(timer);timer=0;transport()
 }
 function jump(i){
   stop();at=Math.min(hi,Math.max(lo,i));paint(true)
 }
 function play(){
   if(at>=hi)at=lo
   timer=setInterval(()=>{
     at=Math.min(hi,at+1)
     if(at===hi)stop()
     paint(true)
   },+$('pace').value)
   paint(true)
 }
 $('lang').onchange=e=>{stop();lang=e.target.value;translate();paint()}
 $('layer').onchange=e=>{manual=e.target.value;paint()}
 $('pickDay').onchange=e=>choose(room,e.target.value)
 $('range').onclick=()=>{stop();all=!all;range();paint()}
 $('slider').oninput=e=>jump(+e.target.value)
 $('prev').onclick=()=>jump(at-1)
 $('next').onclick=()=>jump(at+1)
 $('play').onclick=()=>{if(!timer)play();else{stop();syncLink()}}
 $('pace').onchange=()=>{if(timer){stop();play()}}
 $('swap').onclick=()=>view.switchView()
 $('reset').onclick=()=>view.reset()
 $('minus').onclick=()=>view.zoom(1.18)
 $('plus').onclick=()=>view.zoom(1/1.18)
 $('left').onclick=()=>view.turn(-20)
 $('right').onclick=()=>view.turn(20)
 $('method').onclick=()=>{stop();syncLink();$('details').showModal()}
 $('close').onclick=()=>$('details').close()
 $('theme').onclick=()=>{
   const theme=dark()?'light':'dark'
   try{localStorage.setItem('office-theme',theme)}catch{}
   document.documentElement.dataset.theme=theme
   hint('theme',t(dark()?'lightTheme':'dark'));view.draw();chart()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();syncLink()}})
 const preference=matchMedia('(prefers-color-scheme:dark)')
 let theme
 try{theme=localStorage.getItem('office-theme')}catch{}
 document.documentElement.dataset.theme=theme||(preference.matches?'dark':'light')
 $('ticks').innerHTML='<span></span><span>5 min</span><span></span>'
 range();translate();paint()
 new ResizeObserver(chart).observe($('bands'))
})()
