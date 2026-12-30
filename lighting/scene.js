;(()=>{
 const box=document.querySelector('[data-daylight]')
 if(!box)return
 const live=!!document.getElementById('harvest')
 const lang=(typeof cameraLanguage==='function'?cameraLanguage():document.documentElement.lang).slice(0,2)
 const tr=(en,ko,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const stages=[[9,10,70,1375],[12,27,80,337],[17,51,81,193],[22,83,83,0]]
 const captions=[
 tr('Morning sun dims the window row.','아침 햇빛이 깊이 들어와 창가 출력을 줄입니다.','朝日が差し込み、窓側を減光します。'),
 tr('Less direct sun reaches the east windows.','정오에는 동쪽 창에 닿는 직사광이 줄어듭니다.','正午には東窓の直射光が減ります。'),
 tr('The window row brightens as daylight fades.','해가 기울면 창가 조명도 밝아집니다.','夕方は窓側も明るくします。'),
 tr('After sunset, both rows light occupied desks.','해가 진 뒤에도 사람이 있어 양쪽 모두 밝힙니다.','日没後も在室中は両側を照らします。')]
 box.innerHTML=`<div class="sectionView" translate="no">
 <div class="row"><h2>${tr('Section through the room','이 공간을 옆에서 보면','この部屋を横から見る')}</h2><b data-time></b></div>
 <svg viewBox="0 0 460 204" aria-hidden="true">
 <defs><linearGradient id="windowLight"><stop stop-color="#ffebae"/><stop offset="1" stop-color="#fff0c4" stop-opacity="0"/></linearGradient>
 <linearGradient id="beam" x2="0" y2="1"><stop stop-color="#ffffeb"/><stop offset="1" stop-color="#ffdd93"/></linearGradient></defs>
 <rect width="460" height="204" rx="10" fill="#536779"/>
 <path d="M0 170H460V204H0" fill="#344754"/>
 <path d="M0 0H460V22H0" fill="#344754"/>
 <g data-sun><rect x="7" y="35" width="46" height="111" fill="#b9e6f2"/><circle cx="26" cy="60" r="13" fill="#fff6bb"/><path d="M53 35L448 180H115L53 146Z" fill="url(#windowLight)"/></g>
 <path d="M7 94H53M30 35V146" stroke="#435569" stroke-width="4"/>
 ${[151,349].map(x=>`<g transform="translate(${x} 25)"><path data-beam d="M-35 0H35L106 143H-106Z" fill="url(#beam)"/><rect x="-39" y="-6" width="78" height="7" rx="3" fill="#fff9cd"/><path d="M-47 144V98H47V144M0 98V78" fill="none" stroke="#263949" stroke-width="5"/><rect x="-27" y="62" width="54" height="30" rx="3" fill="#27394b"/><rect x="-24" y="65" width="48" height="24" fill="#a1d5d4"/><path d="M-57 96H57" stroke="#e5c190" stroke-width="6"/><text data-value y="170" fill="white" text-anchor="middle" style="font:bold 23px system-ui"></text></g>`).join('')}
 </svg>
 <p data-note></p>
 <button type="button" data-play></button>
 </div>`
 const get=s=>box.querySelector('[data-'+s+']')
 let frame=0,playing=false,timer
 const labels=[tr('Window','창가','窓側'),tr('Interior','안쪽','室内側')]
 function paint([h,a,b,lux],note){
  get('time').textContent=String(h).padStart(2,'0')+':00'
  const opacity=(e,n)=>{e.style.transition=matchMedia('(prefers-reduced-motion: reduce)').matches?'none':'opacity 1s';e.style.opacity=n}
  opacity(get('sun'),Math.min(1,lux/900))
  box.querySelectorAll('[data-beam]').forEach((e,i)=>opacity(e,[a,b][i]/100))
  box.querySelectorAll('[data-value]').forEach((e,i)=>e.textContent=labels[i]+' '+[a,b][i]+'%')
  get('note').textContent=note
 }
 function pause(){
  clearInterval(timer);playing=false
  get('play').textContent=live?tr('Play four moments in an east-facing office','동쪽 창이 있는 사무실의 하루','東向きオフィスの一日を再生')+' ▶':tr('Play','재생','再生')+' ▶'
 }
 function tick(){
  if(document.hidden)return
  if(live){
   $('hour').value=stages[frame][0];renew()
   get('note').textContent=captions[frame]
  }else paint(stages[frame],captions[frame])
  frame=(frame+1)%4
  if(live&&!frame)pause()
 }
 function play(){
  if(live){
   if(drill)return
   choose(lookup.get(45))
   document.querySelector('[data-case=morning]').click()
   frame=0
  }
  playing=true;get('play').textContent=tr('Pause','일시 정지','一時停止')+' Ⅱ'
  tick();if(playing)timer=setInterval(tick,3400)
 }
 get('play').onclick=()=>playing?pause():play()
 pause()
 if(live){
  window.showRoomLight=(data,warning)=>{
   paint(data,warning)
   get('play').disabled=drill
  }
  for(const e of ['click','input','change'])document.addEventListener(e,ev=>{
   if(ev.target!==get('play')&&playing)pause()
  },true)
  climate()
 }else{
  paint(stages[0],captions[0])
  let allowed=!matchMedia('(prefers-reduced-motion: reduce)').matches
  get('play').addEventListener('click',()=>allowed=playing)
  new IntersectionObserver(([entry])=>{
   if(!entry.isIntersecting)pause()
   else if(allowed&&!playing)play()
  }).observe(box)
 }
})()
