'use strict'
function floorMap(canvas,select){
 const g=canvas.getContext('2d')
 let yaw=-.39,pitch=.73,close=false,drag=null,hits=[],last,raf
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const key=(i)=>['B1','1F','2F','3F'][i]
 function draw(s){
  last=s
  const {room,stack,run,t,layer,colors,unit}=s
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  const d=Math.min(devicePixelRatio||1,2.5)
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
  g.lineCap=g.lineJoin='round';hits=[]
  const cs=Math.cos(yaw),sn=Math.sin(yaw),k=stack ? .36 : pitch,up=Math.sqrt(1-k*k)
  const project=([x,y],z)=>[cs*x-sn*y,-k*(sn*x+cs*y)-z*up]
  const which=stack?[0,1,2,3]:[room.f],z=i=>stack?i*18:0
  const points=close&&!stack?room.p.map(v=>project(v,0)):which.flatMap(i=>levels[i].base.flatMap(a=>a.map(v=>project(v,z(i)))))
  const bounds=[0,1].map(i=>{const a=points.map(p=>p[i]);return [Math.min(...a),Math.max(...a)]})
  const scale=Math.min((w-(stack?75:32))/(bounds[0][1]-bounds[0][0]),(h-65)/(bounds[1][1]-bounds[1][0]+2),close?29:22)*(close&&!stack ? .68 : 1)
  const map=(v,h0)=>project(v,h0).map((a,i)=>(a-(bounds[i][0]+bounds[i][1])/2)*scale+(i?(h-18)/2:w/2))
  function polygon(pts,fill,stroke,width=.7){
   const path=new Path2D()
   pts.forEach(p=>path.lineTo(...p));path.closePath()
   g.fillStyle=fill;g.fill(path)
   if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke(path)}
   return path
  }
  function block(poly,h0,d,top,left,right,line){
   const a=poly.map(p=>map(p,h0)),b=poly.map(p=>map(p,h0+d))
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    polygon([a[i],a[j],b[j],b[i]],a[i][0]>a[j][0]?left:right)
   }
   polygon(b,top,line,.55)
  }
  function badge(x,y,str,active){
   g.font='bold '+(w<470?11:13)+'px system-ui'
   const width=g.measureText(str).width+18
   const px=Math.max(width/2+3,Math.min(w-width/2-3,x))
   g.fillStyle=active?'#12384a':'#ffffffea';g.beginPath();g.roundRect(px-width/2,y-12,width,24,7);g.fill()
   g.fillStyle=active?'white':'#294559';g.textAlign='center';g.textBaseline='middle';g.fillText(str,px,y)
  }
  if(!stack){
   g.strokeStyle='#7996a423';g.lineWidth=.65
   for(let i=-150;i<=150;i+=4){
    g.beginPath();g.moveTo(...map([-150,i],-1));g.lineTo(...map([150,i],-1))
    g.moveTo(...map([i,-150],-1));g.lineTo(...map([i,150],-1));g.stroke()
   }
  }
  let marker
  for(const i of which){
   const l=levels[i],height=z(i)
   g.save();g.shadowColor='#15395650';g.shadowOffsetY=12*d;g.shadowBlur=17*d
   l.base.forEach(p=>polygon(p.map(v=>map(v,height-.72)),'#547991'));g.restore()
   l.base.forEach(p=>block(p,height-.72,.72,'#c0d1dc','#6b8b9e','#39596d','#778c9d'))
   for(const r of l.rooms){
    const state=run.history.get(r.id)?.[t]
    const poly=r.p.map(v=>map(v,height))
    let fill='#e3ebef'
    if(state){
     const a=colors(state),x=map(r.mid,height)
     fill=g.createLinearGradient(x[0]-3,x[1]-18,x[0]+5,x[1]+24)
     fill.addColorStop(0,a);fill.addColorStop(1,a+'aa')
    }
    const path=polygon(poly,fill,'#acbdc9')
    if(!state){
     if(!stack&&r.area>120){
      const [x,y]=map(r.mid,height)
      g.save();g.clip(path)
      g.strokeStyle='#8faabd30';g.lineWidth=.8
      for(let v=-500;v<=500;v+=9){
       g.beginPath();g.moveTo(x+v-220,y-220);g.lineTo(x+v+220,y+220);g.stroke()
      }
      g.restore()
     }
     continue
    }
    hits.unshift({path,id:r.id})
    if(r.id===room.id)marker={path,x:map(r.mid,height),state}
    if(stack)continue
    g.save();g.clip(path)
    if(layer===1){
     for(const v of r.pts){
      const [x,y]=map(v,height)
      const a=g.createRadialGradient(x,y,0,x,y,scale*1.5)
      a.addColorStop(0,'rgba(255,250,174,'+state.output/100+')');a.addColorStop(1,'#fff59e00')
      g.fillStyle=a;g.fillRect(x-2*scale,y-2*scale,4*scale,4*scale)
      g.fillStyle=state.output?'#fffbdf':'#68829a';g.fillRect(x-2,y-1.5,4,3)
     }
    }else if(layer===0&&!state.lost){
     const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1])
     let count=0
     for(let j=1;j<=100&&count<state.people;j++){
      const x=Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*(j*.618%1)
      const y=Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*(j*.414%1)
      if(!g.isPointInPath(path,x*d,y*d))continue
      count++;g.beginPath();g.arc(x,y,Math.min(3,scale*.29),0,Math.PI*2);g.fillStyle='#effffc';g.fill()
     }
    }else if(layer===2){
     const [x,y]=map(r.mid,height)
     g.strokeStyle='#ffffff90';g.lineWidth=1.2
     for(let j=0;j<3;j++){
      g.beginPath();g.ellipse(x,y,scale*(j+1)*.9,scale*k*(j+1)*.9,0,0,Math.PI*2);g.stroke()
     }
    }
    if(state.lost){
     g.strokeStyle='#3840589a';g.lineWidth=2
     const [x,y]=map(r.mid,height)
     for(let j=-150;j<160;j+=8){g.beginPath();g.moveTo(x+j-55,y-55);g.lineTo(x+j+55,y+55);g.stroke()}
    }
    g.restore()
   }
   const walls=[...l.wall,...l.col].sort((a,b)=>project(a[0],0)[1]-project(b[0],0)[1])
   if(!stack){
    g.save();g.shadowBlur=3*d;g.shadowColor='#112f4560';g.shadowOffsetX=d*scale*.36*Math.cos(t/210);g.shadowOffsetY=2*d
    walls.forEach(p=>polygon(p.map(v=>map(v,height)),'#859db2'));g.restore()
   }
   walls.forEach(p=>block(p,height,stack ? .65 : 1.15,'#fff','#8ca4b4','#4c6a7f','#758d9e'))
   l.win.forEach(p=>block(p,height+.05,.65,'#ddf8fc','#69c3db','#4486ae','#4091ab'))
   l.door.forEach(p=>block(p,height,.18,'#fae3bc','#d2975a','#cb925d'))
   if(stack)badge(25,map([0,0],height)[1],key(i),room.f===i)
  }
  if(marker){
   const {path,x:[x,y],state}=marker
   g.lineWidth=4;g.strokeStyle='#ffffffcc';g.stroke(path);g.lineWidth=2;g.strokeStyle='#113845';g.stroke(path)
   const bx=x+(x>w/2?-1:1)*Math.min(w*.15,90),by=y<54?y+36:y-36
   g.beginPath();g.moveTo(x,y);g.lineTo(bx,by);g.stroke()
   g.beginPath();g.arc(x,y,4.5,0,Math.PI*2);g.fillStyle='#143746';g.fill();g.strokeStyle='white';g.stroke()
   badge(bx,by,'R'+room.id+'   '+unit(state),true)
  }
 }
 function redraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(last)draw(last)})}
 canvas.onpointerdown=e=>{if(!e.isPrimary)return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,pitch];cancelAnimationFrame(raf)}
 canvas.onpointermove=e=>{
  if(!drag||!e.isPrimary)return
  yaw=drag[2]+(e.clientX-drag[0])*.009
  pitch=Math.max(.36,Math.min(.99,drag[3]+(e.clientY-drag[1])*.002))
  redraw()
 }
 canvas.onpointerup=e=>{
  if(!e.isPrimary)return
  if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){
   const b=canvas.getBoundingClientRect()
   const hit=hits.find(h=>g.isPointInPath(h.path,(e.clientX-b.left)*canvas.width/b.width,(e.clientY-b.top)*canvas.height/b.height))
   if(hit){close=false;select(hit.id)}
  }
  drag=null
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=null}
 new ResizeObserver(redraw).observe(canvas)
 return {draw,focus(){close=!close;redraw();return close},reset(){yaw=-.39;pitch=.73;close=false;redraw()},rotate(){
  cancelAnimationFrame(raf)
  const a=yaw,start=performance.now()
  function frame(now){
   const p=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/320))
   yaw=a+Math.PI/4*p*p*(3-2*p);draw(last)
   if(p<1)raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
 }}
}
