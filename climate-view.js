/* The two offices side by side. Each one shows its own state at the selected hour. */
;(()=>{
 const {say,lang}=window.Floor
 function office(g,index,row,person,phase,name,state){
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
       for(let i=0;i<8;i++){
         const u=(i+phase)/8,v=u+.074
         g.face(point(u,-.047),point(v,-.047),point(v,.047),point(u,.047),air)
       }
     }
   }
   g.label('room'+index,[origin+2.9,4.75,4.1],name,state,policy)
 }
 // Returns null without WebGL. The page then writes the same states as text.
 window.officeView=(host,names)=>{
  const view=window.createSpatial?.(host,{lang,title:say('두 사무실 단면','Cutaway of the two offices','2室の断面'),target:[0,2.5,1.95],yaw:-9,pitch:30,span:[14.2,7.5],distance:31,panLimit:8,aspect:2.05,mobileAspect:1.75})
  if(!view)return null
  let rows,person,states,phase=0,last=0,frame,visible=false,moving=false
  const draw=()=>view.draw(g=>rows.forEach((row,i)=>office(g,i,row,person,phase,names[i],states[i])))
  function tick(now){
   if(now-last>=65){phase=(now/540)%1;last=now;draw()}
   frame=requestAnimationFrame(tick)
  }
  function update(){
   cancelAnimationFrame(frame)
   if(!rows)return
   draw()
   if(visible&&moving&&rows.some(row=>row.heat!==0))frame=requestAnimationFrame(tick)
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(host)
  return {
   show(both,occupied,text){rows=both;person=occupied;states=text;update()},
   airflow(on){moving=on;update()}
  }
 }
})()
