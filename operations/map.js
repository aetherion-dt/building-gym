'use strict'
// Illustrative furniture layouts fitted to room polygons, not surveyed furnishings.
const layouts={"1":[2.5,4.93,90,1],"5":[8.489,14.617,90,1],"14":[-5.665,9.742,90,1],"27":[-18.222,0.726,90,1],"33":[-19.043,-10.29,90,1],"52":[-17.232,0.906,0,1],"60":[-19.06,-10.01,90,1],"66":[-4.604,-7.488,90,1],"68":[-19.37,-19.71,0,1],"70":[-13.093,-20.026,90,1],"72":[-4.604,-18.777,90,1],"75":[-19.6,17.15,0,0.78],"78":[-13.089,11.085,90,1],"79":[-18.42,9.955,0,1],"81":[-15.795,2.276,90,1],"90":[-18.14,-20.12,0,1],"91":[-10.534,-20.114,90,1],"94":[-8.68,7.79,90,0.78],"95":[-17.15,-12.25,0,0.64],"97":[-20.61,-21.07,90,1],"106":[-15.942,-5.908,0,1],"109":[-17.15,2.45,90,1],"113":[-16.66,11.115,90,1]}
function floorMap(canvas,select){
 const g=canvas.getContext('2d')
 let close=false,hits=[],last,raf
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const rad=Math.PI/180
 const home={target:[0,0,0],pitch:Math.asin(.73)/rad,yaw:.39/rad,span:[70,50],distance:80,panLimit:38,perspective:false}
 const orbit=createOrbit(canvas,home,()=>{if(last)draw(last)},(_,point)=>{
  const [x,y]=point
  const hit=hits.find(h=>g.isPointInPath(h.path,x*canvas.width/canvas.clientWidth,y*canvas.height/canvas.clientHeight))
  if(hit){close=false;select(hit.id)}
 })
 canvas.addEventListener('pointerdown',()=>cancelAnimationFrame(raf))
 const key=(i)=>['B1','1F','2F','3F'][i]
 let pulse=0,started=0
 function draw(s){
  if(last&&(last.room.id!==s.room.id||last.layer!==s.layer)&&!reduced.matches){
   cancelAnimationFrame(pulse)
   started=performance.now()
   const focusFrame=()=>{
    if(document.hidden||reduced.matches)return
    if(last)draw(last)
    if(performance.now()-started<540)pulse=requestAnimationFrame(focusFrame)
   }
   pulse=requestAnimationFrame(focusFrame)
  }
  last=s
  const {room,stack,run,t,layer,colors,unit}=s
  const {clientWidth:w,clientHeight:h}=canvas
  if(!w||!h)return
  const d=Math.min(devicePixelRatio||1,2.5)
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
  g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h)
  g.lineCap=g.lineJoin='round';hits=[]
  const view=orbit.view()
  const yaw=-view.yaw*rad,pitch=Math.sin(rad*view.pitch)
  const cs=Math.cos(yaw),sn=Math.sin(yaw),k=stack ? Math.max(.20,pitch-.37) : pitch,up=Math.sqrt(1-k*k)
  const project=([x,y],z)=>[cs*x-sn*y,-k*(sn*x+cs*y)-z*up]
  const which=stack?[0,1,2,3]:[room.f],z=i=>stack?i*18:0
  // Frame the default bearing once per layout, independently of the orbit angle.
  const k0=stack ? .36 : .73,c0=Math.cos(-.39),s0=Math.sin(-.39)
  const vertices=close&&!stack?room.p:which.flatMap(i=>levels[i].base.flat())
  const xs=vertices.map(([x,y])=>x*c0-y*s0),ys=vertices.map(([x,y])=>x*s0+y*c0)
  const mid=a=>(Math.min(...a)+Math.max(...a))/2
  const width=Math.max(...xs)-Math.min(...xs)
  const height=k0*(Math.max(...ys)-Math.min(...ys))+(stack?54:close?2.85:0)*Math.sqrt(1-k0*k0)
  const baseScale=Math.min((w-(stack?75:32))/width,(h-65)/(height+2),close?82:22)*(close&&!stack?1.16:1)
  const scale=baseScale*home.distance/view.distance
  const center=[mid(xs)*c0+mid(ys)*s0+view.target[0],mid(ys)*c0-mid(xs)*s0+view.target[1]]
  const origin=project(center,stack?27:close?1.075:0)
  home.span=[(w-12)/baseScale,(h-14)/baseScale]
  const map=(v,h0)=>project(v,h0).map((a,i)=>(a-origin[i])*scale+(i?(h-18)/2:w/2))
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
   g.font='bold '+(w<470?12:13)+'px system-ui'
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
   const length=.74*Math.ceil(r.size/2)
   const footprint=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{
    const [u,v]=pt(x*length/2,y*.51)
    return map([u-.12*dx,v-.12*dy],height)
   })
   polygon(footprint,'#0e28352e')
   drawMeetingTable(g,(x,y,z)=>{
    const p=pt(x,y),h=height+z*ratio
    return [...map(p,h),h*k-(sn*p[0]+cs*p[1])*up]
   },r.size,state.lost?0:state.people,glass)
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
  // Project the room boundary and nearby IFC openings onto a cutaway shell.
  function section(l,r,state){
   const vertices=r.p,screen=vertices.map(p=>map(p,0))
   const segments=vertices.slice(1).map((b,i)=>[vertices[i],b])
   const sign=Math.sign(segments.reduce((v,[a,b])=>v+a[0]*b[1]-b[0]*a[1],0))
   const panels=[]
   for(const [a,b] of segments){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1])
    if(len<.01)continue
    const x=(b[0]-a[0])/len,y=(b[1]-a[1])/len
    const nx=sign*y,ny=-sign*x
    const near=sn*nx+cs*ny<0
    const pt=(u,d=0)=>[a[0]+x*u+nx*d,a[1]+y*u+ny*d]
    const parts=[]
    for(const [holes,kind] of [[l.win,1],[l.door,2]]){
     for(const poly of holes){
      const side=poly.map(([u,v])=>(u-a[0])*nx+(v-a[1])*ny)
      if(Math.max(...side)<-.08||Math.min(...side)>.48||Math.max(...side)-Math.min(...side)>.55)continue
      const us=poly.map(([u,v])=>(u-a[0])*x+(v-a[1])*y)
      const start=Math.max(0,Math.min(...us)),end=Math.min(len,Math.max(...us))
      if(end-start>.34)parts.push([start,end,kind])
     }
    }
    const panel=(u,v,kind)=>{
     if(v-u<.01)return
     const p=pt(u),q=pt(v)
     panels.push({p,q,kind,near,depth:project(pt((u+v)/2),0)[1],normal:[nx,ny],width:v-u,
      base:[p,q,pt(v,.14),pt(u,.14)]})
    }
    let cursor=0
    for(const [start,end,kind] of parts.sort((a,b)=>a[0]-b[0])){
     panel(cursor,start,0);panel(Math.max(start,cursor),end,kind)
     cursor=Math.max(cursor,end)
    }
    panel(cursor,len,0)
   }
   g.save();g.shadowColor='#13375352';g.shadowBlur=23*d;g.shadowOffsetY=14*d
   polygon(vertices.map(v=>map(v,-.35)),'#607989');g.restore()
   block(vertices,-.35,.35,'#dfd8c9','#92a5b6','#547085')
   const path=polygon(screen,'#e0d6c8')
   g.save();g.clip(path)
   const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1])
   const left=Math.floor(Math.min(...xs)),bottom=Math.floor(Math.min(...ys))
   const right=Math.ceil(Math.max(...xs)),top=Math.ceil(Math.max(...ys))
   const wood=['#dfd3bf','#e7dccb','#d6c7b0','#e3d3bc','#ddcdb7']
   let row=0
   for(let y=bottom;y<top;y+=.32){
    row++
    for(let x=left-2.4+(row%3)*.8;x<right;x+=2.4){
     const ix=Math.abs(Math.floor(x*7+row*13))%wood.length
     polygon([[x,y],[x+2.4,y],[x+2.4,y+.32],[x,y+.32]].map(p=>map(p,0)),wood[ix],'#b19d7c45',.55)
    }
   }
   g.fillStyle=colors(state)+(layer===4||layer===2?'55':'28');g.fill(path)
   g.fillStyle='rgba(13,36,59,'+(.38*(1-state.output/100)*(1-strength))+')';g.fill(path)
   for(const {p,q,normal:[nx,ny],kind} of panels){
    const dot=dx*nx+dy*ny
    if(kind!==1||strength<.001||dot<=0)continue
    const start=map(p,0),end=map(q,0),cast=v=>map([v[0]-dx*reach,v[1]-dy*reach],0)
    const sun=g.createLinearGradient(...start,...cast(p))
    sun.addColorStop(0,'rgba(255,249,209,'+(.9*strength)+')')
    sun.addColorStop(1,'rgba(255,243,194,'+(.28*strength)+')')
    polygon([start,end,cast(q),cast(p)],sun)
   }
   for(const p of r.pts){
    const [x,y]=map(p,0),rad=scale*1.85
    const gradient=g.createRadialGradient(x,y,0,x,y,rad)
    gradient.addColorStop(0,'rgba(255,249,211,'+state.output/210+')')
    gradient.addColorStop(1,'#ffeac100')
    g.fillStyle=gradient;g.fillRect(x-rad,y-rad,rad*2,rad*2)
   }
   g.strokeStyle='#2b384518';g.lineWidth=scale*.23;g.stroke(path)
   g.strokeStyle='#29354b26';g.lineWidth=scale*.07;g.stroke(path)
   g.restore()
   const line=(p,q,h1,h2,c,width)=>{
    g.beginPath();g.moveTo(...map(p,h1));g.lineTo(...map(q,h2))
    g.strokeStyle=c;g.lineWidth=width;g.stroke()
   }
   function wall({p,q,base,width,near,kind,normal}){
    const height=near?.14:2.5
    const shade=Math.abs(normal[0])>.6?'#bcced4':'#dce8e8'
    if(kind===2){
     block(base,.005,.05,'#947351','#433b2b','#604c36')
     if(!near){
      const at=(v,h)=>map(v,h)
      polygon([at(p,0),at(q,0),at(q,2.15),at(p,2.15)],'#a4bfc5','#556c78',2)
      line(p,q,1.1,1.1,'#dcebec',2);line(p,q,2.15,2.15,'#445660',3)
      block(base,2.18,.32,'#fff',shade,shade)
     }
     return
    }
    if(!kind||near){
     block(base,0,height,near&&kind?'#8cd4e3':'#fcffff',shade,shade,'#91a8b3')
     if(!near)line(p,q,.065,.065,'#697d85',Math.max(1,.1*scale))
     return
    }
    block(base,0,.45,'#f6fdff',shade,shade)
    const gradient=g.createLinearGradient(...map(p,2.38),...map(p,.45))
    gradient.addColorStop(0,'#81c6db');gradient.addColorStop(.64,'#d9f4fa');gradient.addColorStop(1,'#8cb4ca')
    polygon([map(p,.45),map(q,.45),map(q,2.35),map(p,2.35)],gradient,'#456679',1.3)
    const panes=Math.ceil(width/1.3)
    for(let i=0;i<=panes;i++){
     const v=p.map((x,j)=>x+(q[j]-x)*i/panes)
     line(v,v,.45,2.35,'#46657a',Math.max(1,scale*.055))
    }
    line(p,q,1.92,1.92,'#607e91',1.5)
    block(base,2.35,.15,'#f4fcff','#849fab','#849fab')
   }
   panels.sort((a,b)=>a.depth-b.depth)
   panels.filter(s=>!s.near).forEach(wall)
   if(layouts[r.id])fittings(r,state,0)
   else if(state.people){
    // Long, narrow spaces use standing occupants in place of a conference table.
    const taken=[]
    for(let j=1;j<600&&taken.length<state.people;j++){
     const pt=[left+(right-left)*(j*.618%1),bottom+(top-bottom)*(j*.414%1)]
     if(![[-.29,0],[.29,0],[0,-.29],[0,.29]].every(([a,b])=>{
      const [x,y]=map([pt[0]+a,pt[1]+b],0)
      return g.isPointInPath(path,x*d,y*d)
     })||taken.some(v=>Math.hypot(pt[0]-v[0],pt[1]-v[1])<.72))continue
     taken.push(pt)
     const [x,y]=map(pt,0),[,v]=map(pt,1.55)
     g.fillStyle='#0f293938';g.beginPath();g.ellipse(x,y,.32*scale,.18*scale,0,0,7);g.fill()
     line(pt,pt,.12,.8,'#395163',scale*.27)
     line(pt,pt,.83,1.3,'#226993',scale*.42)
     g.fillStyle='#986542';g.beginPath();g.arc(x,v,scale*.16,0,7);g.fill()
    }
   }
   panels.filter(s=>s.near).forEach(wall)
   if(layer===1){
    for(const p of r.pts){
     const v=map(p,2.5)
     if(v[1]<25)continue
     // Draw a separate pool for each powered fixture. Keep the cone
     // on the projected floor and fade it as the controller dims.
     if(state.output>0){
      const [x,y]=map(p,.03),rx=scale*.81,k=state.output/100
      g.save()
      const beam=g.createLinearGradient(v[0],v[1],x,y)
      beam.addColorStop(0,'rgba(255,218,115,'+k*.72+')')
      beam.addColorStop(1,'rgba(255,245,179,'+k*.05+')')
      polygon([[v[0]-rx*.32,v[1]],[v[0]+rx*.32,v[1]],[x+rx,y],[x-rx,y]],beam)
      g.clip(path);g.fillStyle='rgba(255,237,142,'+k*.45+')'
      g.beginPath();g.ellipse(x,y,rx,rx*.59,0,0,Math.PI*2);g.fill();g.restore()
     }
     g.save();g.shadowColor='#ffda72';g.shadowBlur=d*state.output*.17
     const plate=[[-.39,-.1],[.39,-.1],[.39,.1],[-.39,.1]].map(([x,y])=>[x+p[0],y+p[1]])
     block(plate,2.45,.06,state.output?'#fffcce':'#a9b8be','#587283','#859ba2','#a99266')
     g.restore()
    }
   }
   if(layer===4||layer===2||s.combined){
    const ink=layer===2?'#176561':state.hvac>0?'#bf5327':'#2074ae'
    const flow=layer===2?state.ach/6:Math.min(1,Math.abs(state.hvac)/r.area/30)
    if(flow>.005){
     g.save();g.clip(path)
     const vents=r.pts.filter((_,i)=>i===0||i===r.pts.length-1)
     for(const p of vents){
      const origin=map(p,1.48)
      const plate=[[-.25,-.15],[.25,-.15],[.25,.15],[-.25,.15]].map(([x,y])=>[x+p[0],y+p[1]])
      polygon(plate.map(v=>map(v,1.55)),'#ecf4f7','#577280',1)
      for(const offset of [-.07,0,.07])line([p[0]-.18,p[1]+offset],[p[0]+.18,p[1]+offset],1.55,1.55,'#607e86',.85)
      for(let n=-1;n<=1;n++){
       const mid=map([p[0]+n*.12,p[1]],.9),end=map([p[0]+n*.42,p[1]-.36],.12)
       g.strokeStyle=ink;g.globalAlpha=.5+flow*.35;g.lineWidth=1.1+flow*.8
       g.setLineDash([7,4]);g.lineDashOffset=reduced.matches?0:-t*1.5
       g.beginPath();g.moveTo(origin[0]+scale*.12*n,origin[1]);g.quadraticCurveTo(...mid,...end);g.stroke()
      }
     }
     g.restore()
    }
   }

  }
  let marker
  const tables=[]
  for(const i of which){
   const l=levels[i],height=z(i)
   if(glass){section(l,room,run.history.get(room.id)[t]);continue}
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
    if(layer===1&&(s.combined||!window.gridTone?.(state))){
     for(const v of r.pts){
      const [x,y]=map(v,height)
      const a=g.createRadialGradient(x,y,0,x,y,scale*1.5)
      a.addColorStop(0,'rgba(255,250,174,'+state.output/100+')');a.addColorStop(1,'#fff59e00')
      g.fillStyle=a;g.fillRect(x-2*scale,y-2*scale,4*scale,4*scale)
      g.fillStyle=state.output?'#fffbdf':'#68829a';g.fillRect(x-2,y-1.5,4,3)
     }
    }else if(layer===0&&!state.lost&&!layouts[r.id]){
     const xs=r.p.map(p=>p[0]),ys=r.p.map(p=>p[1])
     let count=0
     for(let j=1;j<=100&&count<state.people;j++){
      const u=Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*(j*.618%1)
      const v=Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*(j*.414%1)
      const [x,y]=map([u,v],height)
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
   })
   l.door.forEach(p=>block(p,height,.18,'#fae3bc','#d2975a','#cb925d'))
   if(stack)badge(25,map([0,0],height)[1],key(i),room.f===i)
  }
  if(marker){
   const {path,x:[x,y],state}=marker
   const phase=(performance.now()-started)/500
   if(started&&phase<1&&!reduced.matches){
    g.save()
    g.globalAlpha=.55*(1-phase)
    g.lineJoin='round'
    g.strokeStyle='#1cc7a3'
    g.lineWidth=5+14*phase
    g.stroke(path)
    g.restore()
   }
   g.lineWidth=4;g.strokeStyle='#ffffffcc';g.stroke(path);g.lineWidth=2;g.strokeStyle='#113845';g.stroke(path)
   // Keep the callout and its dot off the seats at the room center.
   const ux=x>w/2?-1:1,uy=y<64?1:-1
   let edge=0
   while(edge<Math.min(180,w*.30)&&g.isPointInPath(path,(x+edge*ux)*d,(y+edge*uy*.58)*d))edge+=2
   const px=x+edge*ux,py=y+edge*uy*.58
   if(px>=0&&px<=w&&py>=0&&py<h-18){
    const bx=px+ux*Math.min(w*.14,76),by=Math.max(16,Math.min(h-39,py+uy*32))
    g.beginPath();g.moveTo(px,py);g.lineTo(bx,by);g.stroke()
    g.beginPath();g.arc(px,py,3,0,Math.PI*2);g.fillStyle='#143746';g.fill();g.strokeStyle='white';g.stroke()
    badge(bx,by,'R'+room.id+'   '+unit(state),true)
   }
  }
  if(!stack){
   const [u,v]=project([dx,dy],0)
   g.save();g.translate(w-31,31)
   g.fillStyle='#fffffff0';g.beginPath();g.arc(0,0,22,0,Math.PI*2);g.fill()
   g.strokeStyle='#91aabb';g.lineWidth=.9;g.stroke()
   const [nx,ny]=project([0,1],0)
   g.save();g.rotate(Math.atan2(ny,nx)+Math.PI/2)
   polygon([[0,-10],[4,5],[0,3],[-4,5]],'#af4136')
   g.fillStyle='#233e53';g.font='bold 12px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('N',0,-15);g.restore()
   if(sky.altitude>0){
    const b=Math.atan2(v,u)
    g.fillStyle='#f2a21e';g.strokeStyle='#9a6309'
    g.beginPath();g.arc(22*Math.cos(b),22*Math.sin(b),4,0,Math.PI*2);g.fill();g.stroke()
   }
   g.restore()
  }
 }
 function redraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(last)draw(last)})}
 new ResizeObserver(redraw).observe(canvas)
 return {draw,focus(){close=!close;orbit.reset();return close},
  reset(){cancelAnimationFrame(raf);close=false;orbit.reset()},
  zoom(factor){orbit.zoom(factor)},
  rotate(){
   cancelAnimationFrame(raf)
   const start=performance.now()
   let angle=0
   function frame(now){
    const p=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/320))
    const next=45*p*p*(3-2*p)
    orbit.turn(angle-next,0)
    angle=next
    if(p<1)raf=requestAnimationFrame(frame)
   }
   raf=requestAnimationFrame(frame)
  }
 }
}
