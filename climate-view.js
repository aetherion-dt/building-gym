;(()=>{
 const lang=(new URLSearchParams(location.search).get('lang')||window.labLocale?.lang||navigator.language).slice(0,2)
 const t=(ko,en,ja)=>lang==='ko'?ko:lang==='ja'?ja:en
 const names=[t('상시 운전','Always on','常時運転'),t('재실 제어','Occupancy','在室連動')]
 const modes=[t('냉방','Cooling','冷房'),t('정지','Off','停止'),t('난방','Heating','暖房')]
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let moving=!motion.matches
 let panel,view,slider,stage,summary,cards,traces,inputs,visible=false,frame,last=0,phase=0
 function office(g,index,row,person){
   const origin=index?0.35:-6.35
   const box=(x,y,z,w,d,h,c)=>g.box(origin+x,y,z,w,d,h,c)
   const round=(x,y,z,r,h,c)=>g.cylinder(origin+x,y,z,r,h,c)
   const policy=index?0x158878:0xb4662b
   const metal=0x435766,wood=0xd9ac74,wall=0xe7eeee
   const active=row.heat!==0
   const air=row.heat<0?0x009ae0:0xef6c29
   box(0,0,-.24,6,5,.24,0xb8c8d0)
   box(0,-.015,-.21,6,.04,.13,policy)
   for(let i=0;i<6;i++)for(let j=0;j<5;j++)
     box(i+.01,j+.01,0,.98,.98,.02,(i+j)%2?0xd5dfe1:0xdde6e8)
   box(0,4.86,0,6,.14,3.25,wall)
   box(index?5.88:0,0,0,.12,4.86,1.05,wall)
   box(.2,4.8,.86,3.1,.04,2.02,metal)
   for(let i=0;i<3;i++){
     box(.26+i,4.76,.94,.94,.05,1.85,0xa7d7e8)
     box(.26+i,4.69,2.52,.94,.12,.05,0xffffff)
   }
   box(.12,4.56,.81,3.24,.32,.08,wood)
   box(3.55,4.42,0,2.18,.43,.92,0x94abb3)
   for(let i=0;i<3;i++)box(3.59+i*.71,4.39,.08,.66,.05,.78,0xf7f4ee)
   for(let i=0;i<6;i++)box(4.72+i*.115,4.49,.93,.1,.26,.32+i%3*.04,i%2?policy:metal)
   // Wall unit with outlet and operating indicator.
   box(3.56,4.48,2.42,2.16,.36,.57,0xffffff)
   box(3.67,4.44,2.46,1.94,.05,.12,metal)
   box(5.36,4.45,2.79,.19,.05,.065,active?air:0x9ea9af)
   for(const x of [1.45,4.3]){
     box(x-1,2,.76,2,.92,.09,wood)
     for(const dx of [-.9,.84])for(const y of [2.08,2.75])box(x+dx,y,.02,.07,.07,.75,metal)
     box(x-.22,2.43,.85,.44,.25,.04,metal)
     box(x-.035,2.54,.88,.07,.08,.35,metal)
     box(x-.48,2.5,1.07,.96,.09,.58,metal)
     box(x-.43,2.48,1.12,.86,.025,.48,person?0x8adacc:0x293c4b)
     box(x-.32,2.08,.85,.64,.21,.03,0xf4f7f8)
     round(x,1.49,.04,.3,.06,metal)
     round(x,1.49,.1,.06,.36,metal)
     box(x-.29,1.19,.44,.58,.58,.1,policy)
     box(x-.29,1.16,.51,.58,.09,.57,metal)
   }
   if(person){
     round(1.45,1.52,.55,.215,.61,0x254c70)
     round(1.45,1.52,1.16,.17,.31,0xc38966)
     round(1.45,1.52,1.39,.18,.12,0x453d3a)
     for(const x of [1.19,1.61]){
       box(x,1.49,.87,.1,.57,.12,0x254c70)
       box(x,1.98,.89,.1,.13,.09,0xc38966)
     }
   }
   round(.55,3.93,.02,.26,.43,0xc77f51)
   for(let i=0;i<5;i++)round(.55+.13*Math.cos(i*1.26),3.93+.13*Math.sin(i*1.26),.45,.093,.54+.16*(i%3),i%2?0x41907b:0x528053)
   if(active){
     for(const lane of [-1,0,1]){
       const point=(s,side)=>[origin+4.64+lane*(.42+.5*s)-.86*s+side,4.42-3.6*s,2.51-.86*s*s-.18*s]
       for(let n=0;n<8;n++){
         const u=(n+phase)/8,v=u+.074
         g.face(point(u,-.047),point(v,-.047),point(v,.047),point(u,.047),air)
       }
     }
   }
   g.label('room'+index,[origin+2.9,4.75,3.45],names[index],row.temp.toFixed(1)+' °C',policy)
 }
 function draw(){
   const i=+slider.value
   view.draw(g=>traces.forEach((trace,j)=>office(g,j,trace[i],inputs[i].occupied)))
 }
 function tick(now){
   if(now-last>=65){phase=(now/540)%1;last=now;draw()}
   frame=requestAnimationFrame(tick)
 }
 function update(){
   cancelAnimationFrame(frame)
   if(!view||panel.hidden||stage.hidden||!traces)return
   const i=+slider.value,input=inputs[i]
   summary.textContent=[
     t('외기','Outside','外気')+' '+input.outdoor.toFixed(1)+' °C',
     input.occupied?t('재실','Occupied','在室'):t('빈방','Empty','空室'),
     input.reading===null?t('재실 신호 누락','Occupancy signal lost','在室信号欠測'):'',
     input.tempMissing?t('온도 신호 누락','Temperature signal lost','温度信号欠測'):''
   ].filter(Boolean).join(' · ')
   traces.forEach((trace,j)=>{
     const r=trace[i]
     cards[j].textContent=names[j]+' · '+modes[1+Math.sign(r.heat)]
     const value=document.createElement('strong')
     value.textContent=r.temp.toFixed(1)+' °C · '+(Math.abs(r.heat)/3).toFixed(2)+' kW'
     cards[j].append(value)
   })
   draw()
   if(visible&&moving&&traces.some(trace=>trace[i].heat!==0))frame=requestAnimationFrame(tick)
 }
 function mount(){
   const chart=document.getElementById('chart')
   slider=document.querySelector('#hourlyView input')
   if(!slider||!window.createSpatial)return
   panel=document.createElement('div')
   panel.id='climatePanel'
   panel.lang=lang
   panel.translate=false
   panel.innerHTML='<nav><button type="button"></button><button type="button"></button></nav><div><p></p><div></div><div class="cvReadings"><div></div><div></div></div><p></p></div>'
   chart.before(panel)
   stage=panel.lastChild
   const [three,two]=panel.firstChild.children
   three.textContent=t('3D 사무실','3D offices','3Dオフィス')
   two.textContent=t('168시간 그래프','168-hour chart','168時間グラフ')
   summary=stage.firstChild
   cards=stage.children[2].children
   stage.lastChild.textContent=t('같은 단일 구역의 두 모의 결과입니다. 시간 말 온도와 소비전력을 표시하며 기류는 냉난방 동작만 나타냅니다.','Two simulations of one zone. End-of-hour temperature and electrical power. Air streams indicate heating or cooling only.','同じ単一区画の2通りの模擬結果です。各時間帯の終了時の温度と消費電力を表示し、気流は冷暖房の動作のみを示します。')
   view=window.createSpatial(stage.children[1],{lang,title:t('사무실 단면','Office cutaway','オフィス断面'),target:[0,2.5,1.6],yaw:-9,pitch:31,span:[15.8,8.3],distance:31,panLimit:8,aspect:2.05,mobileAspect:1.45})
   if(!view){panel.remove();return}
   function toggle(on){
     stage.hidden=flow.hidden=!on
     chart.closest('.plot').classList.toggle('cvSpatial',on)
     three.setAttribute('aria-pressed',String(on))
     two.setAttribute('aria-pressed',String(!on))
     update()
   }
   three.onclick=()=>toggle(true)
   two.onclick=()=>toggle(false)
   const flow=document.createElement('button')
   flow.type='button'
   flow.textContent=t('기류 모션','Air motion','気流の動き')
   function setFlow(enabled){
     moving=enabled
     flow.setAttribute('aria-pressed',String(moving))
     update()
   }
   panel.firstChild.append(flow)
   flow.onclick=()=>setFlow(!moving)
   flow.setAttribute('aria-pressed',String(moving))
   toggle(true)
   new MutationObserver(update).observe(document.querySelector('#hourlyView b'),{childList:true})
   new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(stage.children[1])
   motion.addEventListener('change',()=>setFlow(!motion.matches))
 }
 window.climateView=(data,records)=>{
   traces=data;inputs=records
   if(!panel&&data)mount()
   if(!view)return
   panel.hidden=!data
   update()
 }
})()
