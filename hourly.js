;(()=>{
 const params=new URLSearchParams(location.search)
 const lightPage=/\/(lighting|campus)\//.test(location.pathname)
 let lang
 const t=(ko,en,ja)=>lang==='ja'?ja:lang==='ko'?ko:en
 const by=id=>document.getElementById(id)
 let box,slider,play,stamp,metrics,plot,timer,data,hour,occupied,x,y
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function pause(){
   clearInterval(timer)
   timer=null
   if(play)play.textContent=t('▶ 재생','▶ Play','▶ 再生')
 }
 function seek(i){
   if(!box.isConnected||!box.offsetWidth||hour?.disabled){pause();return}
   slider.value=i
   if(hour && +hour.value!==i){
     hour.value=i
     hour.dispatchEvent(new Event('change',{bubbles:true}))
   }else paint()
 }
 function setup(){
   const requested=params.get('lang')||window.labLocale?.lang
   lang=['ko','en','ja'].includes(requested)?requested:hour||lightPage?'ko':'en'
   box=document.createElement('div')
   box.id='hourlyView'
   box.translate=false
   box.lang=lang
   box.innerHTML='<div class="hvBar"><button type="button"></button><b></b><input type="range" min="0" step="1"></div><div class="hvValues"><span></span><span></span><span></span></div>'
   ;[play,stamp,slider]=box.firstChild.children
   metrics=box.lastChild.children
   slider.max=hour?23:167
   slider.value=hour?hour.value:14
   slider.setAttribute('aria-label',t('모의 시각','Simulation time','模擬時刻'))
   if(hour){
     plot=document.createElement('div')
     plot.className='hvPlot'
     plot.setAttribute('aria-hidden','true')
     box.prepend(plot)
     plot.onclick=e=>{
       const bounds=plot.getBoundingClientRect()
       pause()
       seek(Math.min(23,Math.max(0,Math.floor(24*(e.clientX-bounds.left)/bounds.width))))
     }
     by('numbers').before(box)
   }else{
     by('chart').before(box)
     by('chart').addEventListener('click',e=>{
       const bounds=by('chart').getBoundingClientRect()
       const position=(e.clientX-bounds.left)*by('chart').viewBox.baseVal.width/bounds.width
       pause()
       seek(Math.max(0,Math.min(167,Math.floor((position-x(0))/(x(1)-x(0))))))
     })
   }
   pause()
   play.onclick=()=>{
     if(timer){pause();return}
     play.textContent=t('Ⅱ 정지','Ⅱ Pause','Ⅱ 停止')
     const next=()=>seek((+slider.value+1)%(+slider.max+1))
     timer=setInterval(next,motion.matches?1800:hour?950:550)
     next()
   }
   slider.oninput=e=>{e.stopPropagation();pause();seek(+slider.value)}
   document.addEventListener('visibilitychange',pause)
   motion.addEventListener('change',pause)
   for(const event of ['pointerdown','keydown','input','click']){
     document.addEventListener(event,e=>{if(e.isTrusted&&e.target!==play)pause()},true)
   }
   if(hour)new MutationObserver(()=>{
     play.disabled=slider.disabled=hour.disabled
     if(hour.disabled)pause()
   }).observe(hour,{attributes:true,attributeFilter:['disabled']})
 }
 function paint(){
   const i=+slider.value
   const day=hour?'':new Intl.DateTimeFormat(lang,{weekday:'short',timeZone:'UTC'}).format(Date.UTC(2024,0,1+Math.floor(i/24)))+' '
   stamp.textContent=day+String(i%24).padStart(2,'0')+':00'
   slider.setAttribute('aria-valuetext',stamp.textContent)
   const sim=t('모의','Sim','模擬')
   const names=hour?[t('예약','Schedule','時間指定'),t('선택','Policy','選択')]:[t('상시','Always on','常時'),t('재실 제어','Occupancy','在室連動')]
   const values=hour?data[i]:data.map(trace=>Math.abs(trace[i].heat)/3)
   values.forEach((v,j)=>metrics[j+1].textContent=names[j]+' '+v.toFixed(2)+' kW')
   if(hour){
     metrics[0].textContent=sim+' · '+t('시간 평균','Hourly avg','時間平均')
     const peak=Math.max(1,...data.flat())
     plot.replaceChildren(...data.map(([a,b],j)=>{
       const col=document.createElement('i')
       if(j%6===0)col.dataset.tick=String(j).padStart(2,'0')
       col.className=i===j?'hvSelected':''
       col.style.setProperty('--scheduled',100*a/peak+'%')
       col.style.setProperty('--policy',100*b/peak+'%')
       return col
     }))
   }else{
     metrics[0].textContent=sim+' · '+(occupied[i].occupied?t('재실','Occupied','在室'):t('빈방','Empty','空室'))
     by('hvCursor')?.remove()
     const px=x(i+.5)
     by('chart').insertAdjacentHTML('beforeend','<g id="hvCursor"><path d="M'+px+' 20V237" stroke="currentColor" stroke-width="1.6"/>'+data.map((trace,j)=>'<circle cx="'+px+'" cy="'+y(trace[i].temp)+'" r="4" stroke="white" fill="'+(j?'#007569':'#914610')+'"/>').join('')+'</g>')
   }
 }
 window.hourlyView=(rows,inputs,X,Y)=>{
   if(!rows){pause();if(box)box.hidden=true;return}
   hour=by('hour')
   if(hour&&parent!==window&&params.has('compact'))return
   data=rows;occupied=inputs;x=X;y=Y
   if(!box)setup()
   box.hidden=false
   if(hour)slider.value=hour.value
   paint()
 }
})()
