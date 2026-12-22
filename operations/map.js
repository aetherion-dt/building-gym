'use strict'
// Illustrative furniture layouts fitted to room polygons, not surveyed furnishings.
const layouts={"1":[2.5,4.93,90,1],"5":[8.489,14.617,90,1],"14":[-5.665,9.742,90,1],"27":[-18.222,0.726,90,1],"33":[-19.043,-10.29,90,1],"52":[-17.232,0.906,0,1],"60":[-19.06,-10.01,90,1],"66":[-4.604,-7.488,90,1],"68":[-19.37,-19.71,0,1],"70":[-13.093,-20.026,90,1],"72":[-4.604,-18.777,90,1],"75":[-19.6,17.15,0,0.78],"78":[-13.089,11.085,90,1],"79":[-18.42,9.955,0,1],"81":[-15.795,2.276,90,1],"90":[-18.14,-20.12,0,1],"91":[-10.534,-20.114,90,1],"94":[-8.68,7.79,90,0.78],"95":[-17.15,-12.25,0,0.64],"97":[-20.61,-21.07,90,1],"106":[-15.942,-5.908,0,1],"109":[-17.15,2.45,90,1],"113":[-16.66,11.115,90,1]}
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
  const sky=run.sky[t]
  const az=sky.az*Math.PI/180,dx=Math.sin(az),dy=Math.cos(az)
  const strength=Math.max(0,Math.min(1,sky.light*2.2))*(1-sky.cover/100)
  const reach=Math.min(8,1.85/Math.tan(Math.max(.04,sky.altitude*Math.PI/180)))
  const glass=close&&!stack
  function fittings(r,state,height){
   const fit=layouts[r.id]
   if(!fit||stack)return
   const [ox,oy,rot,ratio]=fit,a=rot*Math.PI/180
   const pt=(x,y)=>[ox+ratio*(x*Math.cos(a)-y*Math.sin(a)),oy+ratio*(x*Math.sin(a)+y*Math.cos(a))]
   const rect=(x,y,w,b)=>[pt(x-w/2,y-b/2),pt(x+w/2,y-b/2),pt(x+w/2,y+b/2),pt(x-w/2,y+b/2)]
   const n=Math.ceil(r.size/2),length=.74*n
   const top=rect(0,0,length,1.02)
   const items=[]
   const table=()=>{
    polygon(top.map(p=>map([p[0]-.12*dx,p[1]-.12*dy],height)),'#0e28352e')
    block(top,height+.6,.13,'#f1d8ae','#9a7452','#b68a60','#a58660')
    if(!glass)return
    polygon(rect(0,0,length*.72,.07).map(p=>map(p,height+.74)),'#906c50')
    for(const x of [-.32,.32])block(rect(length*x,.2,.33,.24),height+.74,.03,'#44667a','#d1d4d6','#d1d4d6')
   }
   for(let i=0;i<r.size;i++){
    const side=i%2?1:-1,col=Math.floor(i/2)
    const x=(col-(n-1)/2)*.74,y=side*.85
    const p=pt(x,y)
    items.push([project(p,0)[1],()=>{
     if(glass){
      block(rect(x,y,.47,.46),height+.32,.13,'#526779','#48606e','#344558')
      block(rect(x,y+.22*side,.46,.08),height+.4,.43,'#93a7b6','#617c8f','#3d5166')
     }else polygon(rect(x,y,.52,.46).map(p=>map(p,height+.43)),'#385365')
     if(i>=state.people||state.lost)return
     const [u,v]=map(p,height+1.09)
     g.fillStyle=i%3===0?'#194c70':i%3===1?'#f7fafb':'#295555'
     g.beginPath();g.ellipse(u,v,Math.max(1.8,scale*.245),Math.max(1.8,scale*.19),0,0,Math.PI*2);g.fill()
     const [hx,hy]=map(p,height+1.32)
     g.beginPath();g.arc(hx,hy,Math.max(1.4,scale*.125),0,Math.PI*2)
     g.fillStyle=glass?'#d5ab86':'#fffcf3';g.fill()
     if(glass){g.strokeStyle='#433e3b';g.lineWidth=1.7;g.stroke()}
    }])
   }
   items.push([project([ox,oy],0)[1],table])
   items.sort((a,b)=>a[0]-b[0]).forEach(item=>item[1]())
  }
  function sunlight(l,height,path){
   if(!strength)return
   g.save();g.clip(path)
   for(const win of l.win){
    let p=win[0],q=win[1]
    for(let j=1;j<win.length;j++){
     if(Math.hypot(win[j][0]-win[j-1][0],win[j][1]-win[j-1][1])>Math.hypot(p[0]-q[0],p[1]-q[1])){
      p=win[j-1];q=win[j]
     }
    }
    const a=map(p,height),b=map(q,height)
    const cast=v=>map([v[0]-dx*reach,v[1]-dy*reach],height)
    const far=cast(p),gradient=g.createLinearGradient(...a,...far)
    gradient.addColorStop(0,'rgba(255,240,174,'+(.64*strength)+')')
    gradient.addColorStop(1,'rgba(255,247,197,'+(.12*strength)+')')
    polygon([a,b,cast(q),far],gradient)
   }
   g.restore()
  }
  if(!stack){
   g.strokeStyle='#7996a423';g.lineWidth=.65
   for(let i=-150;i<=150;i+=4){
    g.beginPath();g.moveTo(...map([-150,i],-1));g.lineTo(...map([150,i],-1))
    g.moveTo(...map([i,-150],-1));g.lineTo(...map([i,150],-1));g.stroke()
   }
  }
  let marker
  const tables=[]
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
    if(layer===0||layer===1||layer===4){
     sunlight(l,height,path)
     if(layouts[r.id])tables.push([r,state,height])
    }
    if(layer===1){
     for(const v of r.pts){
      const [x,y]=map(v,height)
      const a=g.createRadialGradient(x,y,0,x,y,scale*1.5)
      a.addColorStop(0,'rgba(255,250,174,'+state.output/100+')');a.addColorStop(1,'#fff59e00')
      g.fillStyle=a;g.fillRect(x-2*scale,y-2*scale,4*scale,4*scale)
      g.fillStyle=state.output?'#fffbdf':'#68829a';g.fillRect(x-2,y-1.5,4,3)
     }
    }else if(layer===0&&!state.lost&&!layouts[r.id]){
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
    for(const [r,state,h0] of tables)fittings(r,state,h0)
    const [offX,offY]=project([-dx,-dy],0)
    g.save();g.shadowBlur=3*d;g.shadowColor='#112f4560';g.shadowOffsetX=d*scale*.56*offX*strength;g.shadowOffsetY=d*(2+scale*.56*offY*strength)
    walls.forEach(p=>polygon(p.map(v=>map(v,height)),'#859db2'));g.restore()
   }
   walls.forEach(p=>block(p,height,stack ? .65 : 1.15,'#fff','#8ca4b4','#4c6a7f','#758d9e'))
   l.win.forEach(p=>{
    block(p,height+.05,.8,'#defaff','#69c3dbb0','#4486aec0','#4091ab')
    if(!glass)return
    const v=p.slice(0,4)
    const i=Math.hypot(v[0][0]-v[1][0],v[0][1]-v[1][1])>Math.hypot(v[2][0]-v[1][0],v[2][1]-v[1][1])?0:1
    const a=v[i],b=v[i+1]
    const m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.1)
    for(let j=0;j<=m;j++){
     const p0=a.map((u,k)=>u+(b[k]-u)*j/m)
     g.strokeStyle='#365d73';g.lineWidth=1.15;g.beginPath();g.moveTo(...map(p0,height+.05));g.lineTo(...map(p0,height+.9));g.stroke()
    }
   })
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
  if(!stack){
   const [u,v]=project([dx,dy],0)
   g.save();g.translate(w-31,31)
   g.fillStyle='#fffffff0';g.beginPath();g.arc(0,0,22,0,Math.PI*2);g.fill()
   g.strokeStyle='#91aabb';g.lineWidth=.9;g.stroke()
   const [nx,ny]=project([0,1],0)
   g.save();g.rotate(Math.atan2(ny,nx)+Math.PI/2)
   polygon([[0,-10],[4,5],[0,3],[-4,5]],'#af4136')
   g.fillStyle='#233e53';g.font='bold 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('N',0,-15);g.restore()
   if(sky.altitude>0){
    const b=Math.atan2(v,u)
    g.fillStyle='#f2a21e';g.strokeStyle='#9a6309'
    g.beginPath();g.arc(22*Math.cos(b),22*Math.sin(b),4,0,Math.PI*2);g.fill();g.stroke()
   }
   g.restore()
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
