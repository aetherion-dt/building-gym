'use strict'
// A cutaway for the daily profile. Furniture and glazing are illustrative.
// A fixed projection keeps the time comparison on the same scale.
function lightSection(room){
 const lecture=room<2,library=room===4
 let art=''
 const project=(x,y,z)=>[232+25*(x-y),94+11*(x+y)-25*z].map(n=>+n.toFixed(2))
 const poly=(fill,...points)=>{
  art+=`<polygon fill="${fill}" points="${points.map(p=>project(...p)).join(' ')}"/>`
 }
 function line(a,b,color,width=1){
  const [x,y]=project(...a),[u,v]=project(...b)
  art+=`<path d="M${x} ${y}L${u} ${v}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`
 }
 function disk(x,y,z,rx,ry,fill){
  const [cx,cy]=project(x,y,z)
  art+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
 }
 const tile=['#e8e6dc','#c3ced0','#a6b9be'],wood=['#f7dba7','#cca579','#b18559']
 const metal=['#75969f','#365768','#203d50'],mist=['#f8fbfb','#dde9e9','#b8cdd3']
 function box(x,y,z,w,d,h,[top,front,side]){
  const a=x+w,b=y+d,c=z+h
  poly(side,[a,y,z],[a,b,z],[a,b,c],[a,y,c])
  poly(front,[x,b,z],[a,b,z],[a,b,c],[x,b,c])
  poly(top,[x,y,c],[a,y,c],[a,b,c],[x,b,c])
 }
 function plant(x,y,size){
  disk(x,y,.012,15,7,'#143c4833')
  box(x-.19,y-.19,.01,.38,.38,.43,tile)
  for(let i=0;i<12;i++){
   const a=i*2.4,r=.18+(i%4)*.08
   const dx=r*Math.cos(a),dy=r*Math.sin(a),h=size*(.58+(i%5)*.12)
   poly(['#1b7063','#428e77','#80af79','#356d58'][i%4],[x,y,.42],[x+dx*.6-dy*.28,y+dy*.6+dx*.28,h*.85],[x+dx,y+dy,h],[x+dx*.5+dy*.3,y+dy*.5-dx*.3,h*.74])
  }
 }
 function desk(x,y){
  disk(x+.15,y+.2,.01,36,13,'url(#deskShade)')
  for(const dx of [-.72,.69])box(x+dx,y-.33,0,.06,.7,.71,metal)
  box(x-.88,y-.4,.72,1.76,.83,.09,wood)
  if(library){
   for(let j=0;j<3;j++)box(x-.64,y-.07,.81+j*.055,.37,.28,.052,j===0?metal:mist)
   box(x+.04,y-.19,.81,.49,.4,.02,mist)
  }else{
   box(x-.27,y-.23,.82,.54,.18,.027,metal)
   box(x-.04,y-.21,.83,.08,.05,.21,metal)
   box(x-.45,y-.27,.97,.9,.068,.47,metal)
   poly('#27556b',[x-.412,y-.20,1.01],[x+.412,y-.20,1.01],[x+.412,y-.20,1.401],[x-.412,y-.20,1.401])
   for(let j=0;j<4;j++)line([x-.33,y-.192,1.31-j*.07],[x+.24-(j%3)*.13,y-.192,1.31-j*.07],j===1?'#8edccd':'#6a9cbd',1)
   box(x-.3,y+.08,.815,.6,.15,.025,mist)
  }
  box(x+.57,y+.04,.81,.12,.12,.19,mist)
  const c=y+.73
  disk(x,c,.01,14,6,'#143c4826')
  line([x-.23,c,.07],[x+.23,c,.07],'#496170',2)
  line([x,c-.23,.07],[x,c+.23,.07],'#496170',2)
  box(x-.045,c-.045,.06,.09,.09,.4,metal)
  box(x-.25,c-.23,.44,.5,.46,.1,metal)
  box(x-.23,c+.18,.51,.46,.085,.49,['#4d8587','#286267','#245258'])
 }
 function shelf(x,y){
  box(x,y,0,1.3,.35,1.55,wood)
  for(let j=0;j<3;j++){
   box(x+.045,y+.34,.11+j*.45,1.21,.03,.37,metal)
   for(let i=0;i<9;i++){
    const color=['#799fac','#dfcaa7','#e9a473','#286967'][(i+j)%4]
    box(x+.1+i*.12,y+.35,.11+j*.45,.092,.034,.2+((i+j)%3)*.06,[color,color,color])
   }
  }
 }
 art=`<svg class="roomSlice" viewBox="42 -4 440 306" aria-hidden="true">
 <defs>
  <linearGradient id="windowLight" x2="0" y2="1"><stop stop-color="#8bc6df"/><stop offset="1" stop-color="#e1f5f8"/></linearGradient>
  <linearGradient id="windowDusk" x2="0" y2="1"><stop stop-color="#1d344f"/><stop offset="1" stop-color="#68869f"/></linearGradient>
  <radialGradient id="deskShade"><stop stop-color="#172f48" stop-opacity=".38"/><stop offset="1" stop-color="#133549" stop-opacity="0"/></radialGradient>
  <radialGradient id="lampPool"><stop stop-color="#fff6b5" stop-opacity=".86"/><stop offset=".55" stop-color="#fff6b5" stop-opacity=".43"/><stop offset="1" stop-color="#ffe38e" stop-opacity="0"/></radialGradient>
  <linearGradient id="lampRay" x2="0" y2="1"><stop stop-color="#fff8bd" stop-opacity=".5"/><stop offset="1" stop-color="#fffac5" stop-opacity=".01"/></linearGradient>
 </defs><g class="interior">`
 disk(4.6,3.45,-.37,211,79,'url(#deskShade)')
 box(-.14,-.14,-.3,9.14,6.74,.26,metal)
 box(0,0,-.04,9,6.6,.04,tile)
 for(let x=.75;x<9;x+=.75)line([x,0,0],[x,6.6,0],'#bac4c5',.55)
 for(let y=.75;y<6.6;y+=.75)line([0,y,0],[9,y,0],'#bac4c5',.55)
 box(-.14,0,0,.15,6.6,3.15,mist)
 box(-.14,-.14,0,9.14,.18,3.15,mist)
 for(let j=0;j<5;j++){
  const a=.19+j*1.26,b=a+1.17
  const pane=[[.02,a,.47],[.02,b,.47],[.02,b,2.88],[.02,a,2.88]]
  poly('url(#windowDusk)',...pane)
  art+='<g class="windowGlow">'
  poly('url(#windowLight)',...pane)
  poly('#ffffff38',[.03,a,.47],[.03,b-.22,2.88],[.03,b,2.88],[.03,a+.22,.47])
  art+='</g>'
  line([.025,a,.47],[.025,a,2.88],'#627f90',1.6)
  line([.025,a,2.28],[.025,b,2.28],'#668392',1.2)
  box(.01,a,.38,.14,1.19,.09,mist)
 }
 art+='<g class="windowGlow">'
 for(let j=0;j<5;j++)poly('#faffed96',[.02,.18+j*1.26,.01],[.02,1.28+j*1.26,.01],[3.4,.82+j*1.26,.01],[3.4,Math.max(.02,-.28+j*1.26),.01])
 art+='</g>'
 for(let i=0;i<15;i++)box(.16+i*.135,.045,.01,.077,.054,3.05,wood)
 box(2.5,.055,.99,3.5,.08,1.62,metal)
 box(2.58,.135,1.07,3.34,.01,1.46,mist)
 for(let i=0;i<8;i++)box(2.95+i*.17,.15,1.39,.11,.02,.22+(i*7%9)*.068,metal)
 for(let i=0;i<5;i++)line([4.55,.16,2.1-i*.12],[5.55-i%2*.26,.16,2.1-i*.12],'#72a29d',1.65)
 box(7.35,.05,.01,1.25,.1,2.58,metal)
 box(7.42,.15,.01,1.11,.06,2.5,wood)
 box(7.5,.21,1.31,.95,.025,1.09,['#8fbcc2','#8fbcc2','#7ca4af'])
 line([8.27,.24,1.09],[8.46,.24,1.09],'#233d4d',2)
 plant(.58,.64,1.65)
 if(library){shelf(1,.15);shelf(5.7,.15)}
 else {box(2.8,.12,.02,2.86,.48,.68,wood);box(3.81,.2,.72,.7,.22,.08,metal)}
 plant(6.69,.57,1.24)
 for(let row=0;row<2;row++){
  for(let col=0;col<3;col++){
   const x=1.7+col*2.6,y=1.8+row*2.48
   if(lecture){
    for(const dx of [-.92,.86])box(x+dx,y-.21,0,.08,.45,.72,metal)
    box(x-1.05,y-.32,.72,2.1,.65,.09,wood)
    for(const dx of [-.51,.51]){
     box(x+dx-.17,y-.13,.81,.34,.27,.026,mist)
     box(x+dx-.16,y+.55,.02,.32,.27,.44,metal)
     box(x+dx-.235,y+.5,.46,.47,.35,.07,wood)
     box(x+dx-.235,y+.8,.53,.47,.06,.46,metal)
    }
   }else desk(x,y)
  }
 }
 plant(.61,5.84,1.37)
 if(library)shelf(7.32,5.9)
 else {box(8.34,4.65,.01,.55,1.49,.79,mist);plant(8.55,5.19,1.53)}
 art+='</g><g class="ceilingGlow">'
 for(let row=0;row<2;row++)for(let col=0;col<3;col++){
  const x=1.7+col*2.6,y=1.8+row*2.48
  disk(x,y,.81,52,28,'url(#lampPool)')
  poly('url(#lampRay)',[x-.84,y,2.77],[x+.84,y,2.77],[x+1.45,y,.75],[x-1.45,y,.75])
 }
 art+='</g>'
 for(let row=0;row<2;row++)for(let col=0;col<3;col++){
  const x=1.7+col*2.6,y=1.8+row*2.48
  box(x-.85,y-.07,2.77,1.7,.14,.1,metal)
  art+='<g class="ceilingGlow">'
  line([x-.84,y+.06,2.75],[x+.84,y+.06,2.75],'#fff5ad',4)
  line([x-.84,y+.06,2.75],[x+.84,y+.06,2.75],'#fffef2',2)
  art+='</g>'
 }
 return art+'</svg>'
}
