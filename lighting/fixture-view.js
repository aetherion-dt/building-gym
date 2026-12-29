// Orthographic cutaway. All polygons, fixture picks and light pools share a camera.
window.drawLuminaireView=function(ctx,w,h,camera,level,room,scope,frame,mark,dark,daylight=null,inside=null) {
 // One sampled cell per virtual luminaire. No extrapolation beyond the grid.
 const field=daylight!=null&&scope==='room'
 const {azimuth,elevation,scale,dx,dy}=camera
 const local=scope==='room',angle=(local?-.32:-.56)+azimuth
 const C=Math.cos(angle),S=Math.sin(angle)
 const tilt=Math.min(1.51,Math.max(.35,(local?.89:.68)+elevation))
 const k=Math.sin(tilt),up=Math.cos(tilt)
 const shell=local?[room.p]:level.base
 const pts=shell.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1])
 const cx=inside?.focus?.[0]??(Math.min(...xs)+Math.max(...xs))/2,cy=inside?.focus?.[1]??(Math.min(...ys)+Math.max(...ys))/2
 // Freeze the fit while orbiting. The ceiling plane is a modeling assumption.
 const phi=local?-.32:-.56
 const homeExtent=pts.map(([x,y])=>[(x-cx)*Math.cos(phi)-(y-cy)*Math.sin(phi),(x-cx)*Math.sin(phi)+(y-cy)*Math.cos(phi)])
 const width=2*Math.max(...homeExtent.map(v=>Math.abs(v[0])))
 const height=2*Math.max(...homeExtent.map(v=>Math.abs(v[1])))*(local?.78:.63)+2.85
 const m=inside?.focus?Math.min(w/10,h/8)*scale:Math.min((w-28)/(width+.6),(h-14)/height)*scale
 const zLight=2.6
 const P=(x,y,z=0)=>[w/2+dx+m*(C*(x-cx)-S*(y-cy)),h/2+dy-m*((S*(x-cx)+C*(y-cy))*k+(z-(field?0:1))*up)]
 const depth=([x,y])=>-S*x-C*y
 const path=(points,z=0)=>{
  const p=new Path2D()
  points.forEach((v,i)=>p[i?'lineTo':'moveTo'](...P(...v,z)))
  p.closePath()
  return p
 }
 const fill=(shape,base,line,size=1)=>{
  ctx.fillStyle=base;ctx.fill(shape)
  if(line){ctx.lineWidth=size;ctx.strokeStyle=line;ctx.stroke(shape)}
 }
 const segment=(a,b,color,thick=1)=>{
  ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=thick;ctx.stroke()
 }
 const slab=(poly,z,d,base,rim)=>{
  const sides=poly.map((a,i)=>[a,poly[(i+1)%poly.length]])
  sides.sort(([a,b],[u,v])=>depth(a)+depth(b)-depth(u)-depth(v))
  for(const [a,b] of sides){
   const p=new Path2D()
   p.moveTo(...P(...a,z));p.lineTo(...P(...b,z));p.lineTo(...P(...b,z+d));p.lineTo(...P(...a,z+d));p.closePath()
   const shade=Math.abs(P(...a)[1]-P(...b)[1])>Math.abs(P(...a)[0]-P(...b)[0])*.5
   fill(p,shade?'#52677b':'#748b9f')
  }
  fill(path(poly,z+d),base,rim,.85)
 }
 function pool(x,y,rad,alpha,color){
  ctx.save();ctx.translate(x,y);ctx.scale(1,k)
  const glow=ctx.createRadialGradient(0,0,0,0,0,rad)
  for(const [r,t] of [[0,1],[.32,.84],[.64,.34],[1,0]])glow.addColorStop(r,'rgba('+color+','+alpha*t+')')
  ctx.fillStyle=glow;ctx.fillRect(-rad,-rad,rad*2,rad*2);ctx.restore()
 }
 ctx.save();ctx.lineJoin='round'
 const bg=ctx.createLinearGradient(0,0,0,h)
 bg.addColorStop(0,dark?'#142537':'#eff5f8');bg.addColorStop(1,dark?'#203647':'#dae6ec')
 ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
 const span=(w+h)/m*1.8,step=Math.max(1,Math.ceil(32/m))
 const grid=dark?'#accce015':'#7593a726'
 for(let u=-Math.ceil(span/step);u<=Math.ceil(span/step);u++){
  segment(P(cx+u*step,cy-span,-1),P(cx+u*step,cy+span,-1),grid,.65)
  segment(P(cx-span,cy+u*step,-1),P(cx+span,cy+u*step,-1),grid,.65)
 }
 const lights=[],regions=[]
 ctx.save();ctx.shadowColor='#0a263a66';ctx.shadowBlur=18;ctx.shadowOffsetY=8
 for(const p of shell)fill(path(p,-.65),'#617387')
 ctx.restore()
 shell.forEach(p=>slab(p,-.56,.56,'#617789','#4d6379'))
 for(const r of local?[room]:level.rooms){
  const data=frame(r),chosen=r.id===room.id,shape=path(r.p)
  regions.push({shape,id:r.id})
  ctx.save()
  fill(shape,chosen?'#162a3e':'#283b4e')
  ctx.clip(shape)
  for(let d=0;d<2;d++){
   const bound=r.p.map(pt=>pt[d])
   for(let u=Math.floor(Math.min(...bound));u<Math.max(...bound);u+=local?1:2){
    const a=d?[cx-span,u]:[u,cy-span],b=d?[cx+span,u]:[u,cy+span]
    segment(P(...a),P(...b),'#acc9dd25',.65)
   }
  }
  if(inside){
   // Illustrative floor wash, clipped to the selected footprint.
   for(const [i,pt] of r.pts.entries()){
    const strength=1-Math.exp(-inside.lux[i]/540)
    if(strength)pool(...P(...pt),m*2.8,strength*.87,'255,245,184')
   }
  }
  for(const [i,[x,y]] of r.pts.entries()){
   const n=data[i],power=n/100,[u,v]=P(x,y,zLight),[a,b]=P(x,y)
   if(field){
    const q=Math.min(1,daylight[i]/500)
    const stops=[[39,68,101],[30,126,148],[86,190,176],[235,218,141],[255,177,66]]
    const j=Math.min(3,Math.floor(q*4))
    const rgb=stops[j].map((c,d)=>Math.round(c+(stops[j+1][d]-c)*(q*4-j)))
    const step=1.213
    const cell=path([[x-step,y-step],[x+step,y-step],[x+step,y+step],[x-step,y+step]])
    fill(cell,'rgb('+rgb.join(',')+')','#0b2c423b',.6)
    lights.push({x,y,i,u:a,v:b,a,b,n,room:r.id,shape,chosen,cell})
    continue
   }
   if(n)pool(a,b,m*1.96,Math.min(.94,power*1.04),'255,194,94')
   if(n)pool(a,b,m*.9,power*.78,'255,239,179')
   lights.push({x,y,i,u,v,a,b,n,room:r.id,shape,chosen})
  }
  ctx.restore()
  fill(shape,'transparent',local?'#a6becd':chosen?'#40ead6':'#a3bac8',local?2:chosen?2.2:.8)
 }
 if(local){
  const d=(pt,a,b)=>{
   const x=b[0]-a[0],y=b[1]-a[1]
   const t=Math.max(0,Math.min(1,((pt[0]-a[0])*x+(pt[1]-a[1])*y)/(x*x+y*y||1)))
   return Math.hypot(pt[0]-a[0]-t*x,pt[1]-a[1]-t*y)
  }
  if(inside){
   const shape=path(room.p),p=room.p
   const sign=Math.sign(p.reduce((s,[x,y],i)=>s+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0))
   ctx.save();ctx.clip(shape);ctx.shadowBlur=Math.min(32,m*.85);ctx.shadowColor='#020e21'
   ctx.strokeStyle='#0d233c88';ctx.lineWidth=m*.28;ctx.stroke(shape);ctx.restore()
   for(const [i,a] of p.entries()){
    const b=p[(i+1)%p.length],A=P(...a),B=P(...b)
    if((B[0]-A[0])*sign>=0)continue
    const wall=new Path2D()
    for(const v of [A,B,P(...b,2.95),P(...a,2.95)])wall.lineTo(...v)
    wall.closePath()
    const wash=ctx.createLinearGradient(...A,...P(...a,2.95))
    wash.addColorStop(0,'#253747');wash.addColorStop(1,'#658296')
    fill(wall,wash,'#91adbd')
    ctx.save();ctx.clip(wall)
    for(const [j,pt] of room.pts.entries()){
     const dist=d(pt,a,b)
     if(dist>4)continue
     const t=Math.max(0,Math.min(1,((pt[0]-a[0])*(b[0]-a[0])+(pt[1]-a[1])*(b[1]-a[1]))/Math.hypot(b[0]-a[0],b[1]-a[1])**2))
     const xy=P(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),1.7)
     pool(...xy,m*2.5,Math.min(.84,(inside.lux[j]/800+inside.power[j]/130)/(1+dist*.35)),'255,230,162')
    }
    ctx.restore()
   }
  }
  for(const win of level.win){
   if(!win.some(v=>room.p.some((a,i)=>d(v,a,room.p[(i+1)%room.p.length])<.48)))continue
   if(inside){
    const a=win[0],b=win.reduce((best,v)=>Math.hypot(v[0]-a[0],v[1]-a[1])>Math.hypot(best[0]-a[0],best[1]-a[1])?v:best)
    const pane=new Path2D()
    for(const v of [P(...a,.7),P(...b,.7),P(...b,2.65),P(...a,2.65)])pane.lineTo(...v)
    pane.closePath()
    fill(pane,inside.sun.altitude>0?'#89e7ff75':'#23465a88','#42bcdc',1)
    const {altitude,az,clouds}=inside.sun
    if(altitude>0&&inside.direct){
     const length=Math.min(8,2.6/Math.tan(altitude))
     const shift=([x,y])=>[x-length*Math.sin(az),y-length*Math.cos(az)]
     ctx.save();ctx.clip(path(room.p))
     const ray=ctx.createLinearGradient(...P(...a),...P(...shift(a)))
     ray.addColorStop(0,'rgba(255,238,152,'+(.65*(1-clouds)**2*inside.direct)+')')
     ray.addColorStop(1,'#ffdb7000')
     fill(path([a,b,shift(b),shift(a)]),ray)
     ctx.restore()
    }
   }
   fill(path(win,.14),'#66cce7','#298bb1',1)
  }
 }else{
  for(const wall of [...level.wall,...level.col])slab(wall,.01,.46,'#c7d6e0','#a0b5c5')
  level.win.forEach(p=>fill(path(p,.16),'#76e0ff'))
 }
 lights.sort((a,b)=>a.v-b.v)
 const targets=[]
 for(const {x,y,i,u,v,a,b,n,room:id,shape,chosen,cell} of lights){
  const picked=chosen&&mark===i
  const power=n/100
  if(field){
   // The arc stays in screen space, anchored to its sample through the same camera.
   const radius=Math.max(2.2,Math.min(10,m*k*.62))
   const arc=(size,f,tone,weight)=>{
    ctx.beginPath();ctx.arc(a,b,size,-Math.PI/2,Math.PI*(2*f-.5))
    ctx.lineWidth=weight;ctx.strokeStyle=tone;ctx.stroke()
   }
   ctx.save()
   ctx.clip(shape)
   if(picked)fill(cell,'#ffffff12','#fff',2)
   ctx.beginPath();ctx.arc(a,b,radius+1.8,0,Math.PI*2);ctx.fillStyle='#10283fda';ctx.fill()
   arc(radius,1,'#ffffff45',1.2)
   if(power)arc(radius,power,'#fff',radius>5?2.6:1.75)
   if(picked)arc(radius+3.6,1,'#fff',1.6)
   ctx.restore()
   targets.push({i,u,v,a,b,id})
   continue
  }
  const sz=Math.min(1.2,Math.max(local?.88:.72,6/m))
  const size=Math.max(2.35,m*sz/2)
  const rect=(w,d)=>path([[x-w,y-d],[x+w,y-d],[x+w,y+d],[x-w,y+d]],zLight)
  if(n){
   const beam=ctx.createLinearGradient(u,v,a,b)
   beam.addColorStop(0,'rgba(255,248,204,'+(picked?.72:.46*power)+')')
   beam.addColorStop(1,'rgba(255,228,154,.01)')
   ctx.beginPath();ctx.moveTo(u-size*.6,v);ctx.lineTo(a-m*1.2,b);ctx.lineTo(a+m*1.2,b);ctx.lineTo(u+size*.6,v);ctx.closePath()
   ctx.fillStyle=beam;ctx.fill()
   pool(u,v,size*2.25,.51*power,'255,222,137')
  }
  if(picked){
   ctx.save();ctx.clip(shape);ctx.beginPath();ctx.ellipse(a,b,1.16*m,1.16*m*k,0,0,Math.PI*2);ctx.strokeStyle='#62f3df';ctx.lineWidth=1.5;ctx.stroke();ctx.restore()
   segment([u,v],[a,b],'#68e7d4',1.2)
  }
  if(m>7){
   ctx.save();ctx.translate(0,Math.max(1,m*.075));fill(rect(sz*.52,sz*.27),'#0b1c2c','#061a2b',.7);ctx.restore()
   fill(rect(sz*.52,sz*.27),n?'#ffe3a0':'#253748',n?'#ffe394':'#7994ac',.9)
   fill(rect(sz*.45,sz*.20),n?'hsl(46 100% '+(45+power*65)+'%)':'#43586d')
  }else{
   ctx.beginPath();ctx.arc(u,v,size*.8,0,Math.PI*2)
   ctx.fillStyle=n?'hsl(43 100% '+(43+power*64)+'%)':'#748ea5';ctx.fill()
  }
  if(picked){
   ctx.beginPath();ctx.arc(u,v,size+4,0,Math.PI*2);ctx.strokeStyle='#5cffe4';ctx.lineWidth=2;ctx.stroke()
  }
  targets.push({i,u,v,a,b,id})
 }
 ctx.restore()
 return {targets,regions}
}
