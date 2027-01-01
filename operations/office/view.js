'use strict'
function officeView(notify){
 const host=document.getElementById('picture'),mesh=document.getElementById('mesh')
 const plan=document.getElementById('floor'),ctx=plan.getContext('2d')
 const compass=document.getElementById('compass')
 const control=document.getElementById('orbit')
 const small=matchMedia('(prefers-reduced-motion:reduce)')
 let paint,data,top=false,frame=0,lamp=0,west=0
 const home={target:[0,0,.94],distance:16,yaw:28,pitch:31,minPitch:12,maxPitch:88,
   perspective:true,panLimit:2.1,minZoomFactor:.46,span:[7.82,6.12]}
 const orbit=createOrbit(host,home,draw)
 function acquire(){
   try{paint=officeMesh(mesh)}catch{paint=null}
   host.dataset.renderer=paint?'webgl2':'plan'
   setTop(top)
 }
 function setTop(v){
   top=v||!paint
   control.hidden=top
   mesh.hidden=top
   plan.hidden=!top
   orbit.enable(!top)
   host.style.touchAction='pan-y'
   notify(top,!!paint)
   draw()
 }
 function flat(w,h,room,dark){
   const {w:a,d:b,door}=room, scale=Math.min((w-55)/a,(h-72)/b)
   const border=dark?'#6e909d':'#7792a6'
   const fill=dark?'#334759':'#f1f6fa'
   ctx.save()
   ctx.translate(w/2-a*scale/2,h/2-b*scale/2)
   ctx.scale(scale,scale)
   ctx.fillStyle=fill
   ctx.strokeStyle=border
   ctx.lineWidth=.09
   ctx.fillRect(0,0,a,b)
   ctx.strokeRect(0,0,a,b)
   ctx.fillStyle=dark?'#516673':'#d1dee6'
   const tall=b>4.7
   const l=b>6?3.55:2.34
   ctx.translate(a/2,b/2)
   if(tall)ctx.rotate(Math.PI/2)
   ctx.fillRect(-l/2,-.62,l,1.24)
   for(const u of [-1,1]){
     ctx.fillStyle=lamp>.5?'#f8bc45':border
     ctx.fillRect(-l/2+.12,u*.857-.08,l-.24,.16)
     for(let i=.57;i<l;i+=1.17){
       ctx.fillStyle=dark?'#86c4c6':'#50818e'
       ctx.fillRect(i-.2-l/2,u*1.19-.2,.4,.4)
       ctx.fillRect(i-.2-l/2,u*.2-.06,.4,.12)
     }
   }
   if(tall)ctx.rotate(-Math.PI/2)
   ctx.translate(-a/2,-b/2)
   ctx.fillStyle=fill
   if(door[0]==='e')ctx.fillRect(a-.1,door[1],.2,1.07)
   else ctx.fillRect(door[1],b-.1,1.07,.2)
   ctx.fillStyle='#07988d'
   if(door[0]==='e')ctx.fillRect(a-.10,room.panel-.10,.2,.2)
   else ctx.fillRect(room.panel-.10,b-.10,.2,.2)
   for(const [p,d]of room.west){
     const g=ctx.createLinearGradient(0,0,a*.53,0)
     g.addColorStop(0,'rgba(241,171,23,'+(.06+west*.7)+')')
     g.addColorStop(1,'rgba(241,171,23,0)')
     ctx.fillStyle=g;ctx.fillRect(0,p,a*.53,d)
   }
   ctx.fillStyle='#4bb6dd'
   for(const [p,d]of room.west)ctx.fillRect(-.086,p,.172,d)
   for(const [p,d]of room.north)ctx.fillRect(p,-.086,d,.172)
   ctx.restore()
 }
 const tag=document.getElementById('label'),line=document.getElementById('leader')
 // A single movable annotation keeps the selected measurement tied to its
 // source. Occupancy is a room aggregate and has no spatial endpoint.
 function annotate(w,h,v){
   const {room:r,layer:k}=data
   line.style.visibility='hidden'
   tag.hidden=k==='off'
   if(tag.hidden)return
   const panelSouth=r.door[0]==='s'
   const surface=k==='solar'&&!r.west.length
   let point=k==='air'?(panelSouth?[r.panel-r.w/2,-r.d/2,1.6]:[r.w/2,r.d/2-r.panel,1.6]):
     k==='solar'&&r.west.length?[-r.w/2,r.d/2-r.west[0][0]-r.west[0][1]/2,1.42]:
     k==='lamp'?(r.d>4.7?[.857,.0,2.4]:[.0,.857,2.4]):[0,0,1.2]
   if(v&&k==='air'&&(panelSouth?v.forward[1]>0:v.forward[0]<0))point[2]=.17
   if(v&&k==='solar'&&v.forward[0]>0)point[2]=.17
   if(v&&k==='lamp'&&v.pitch>70)point[2]=.78
   const flatScale=Math.min((w-55)/r.w,(h-72)/r.d)
   const [x,y]=v?v.project(point):[w/2+point[0]*flatScale,h/2-point[1]*flatScale]
   const tw=tag.offsetWidth,th=tag.offsetHeight
   const right=(x<w*.5&&k!=='solar')||x<w*.35
   let u=right?w-tw-14:14
   let t=Math.max(h>285?74:56,Math.min(h-th-56,y-th-10))
   if(right&&t<106&&h>290)u-=19
   const aggregate=surface||k==='count'
   if(aggregate){u=13;t=h*.5-th*.5}
   else if(Math.abs(u+tw/2-x)<tw*.5+18&&h>265){
     t=y>h*.5?Math.max(60,y-th-46):Math.min(h-th-57,y+38)
   }
   tag.style.transform='translate('+Math.round(u)+'px,'+Math.round(t)+'px)'
   if(!aggregate&&x>=3&&x<=w-3&&y>=3&&y<=h-3){
     const start=u+(right?0:tw)
     line.firstElementChild.setAttribute('d','M'+start+' '+(t+th/2)+' L'+x+' '+y)
     line.lastElementChild.setAttribute('cx',x)
     line.lastElementChild.setAttribute('cy',y)
     line.style.visibility='visible'
   }
 }
 function draw(){
   if(!data)return
   const w=host.clientWidth,h=host.clientHeight,ratio=Math.min(2,window.devicePixelRatio||1)
   if(w<=1||h<=1)return
   const cv=top?plan:mesh
   if(cv.width!==Math.round(w*ratio)||cv.height!==Math.round(h*ratio)){
     cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio)
   }
   const dark=document.documentElement.dataset.theme==='dark'
   if(top){
     ctx.setTransform(ratio,0,0,ratio,0,0)
     ctx.clearRect(0,0,w,h)
     flat(w,h,data.room,dark)
     annotate(w,h,null)
     compass.style.transform='rotate(0deg)'
   }else{
     const large=data.room.d>6
     home.span[0]=(large?9.74:8.16)*(w<440?1.04:1)
     home.span[1]=(large?8.35:7.04)*(h<300?1.035:1)
     const v=orbit.view()
     compass.style.transform='rotate('+v.yaw+'deg)'
     paint(v,data.room,lamp,west,dark)
     annotate(w,h,v)
   }
 }
 function sync(room,sample,animate,layer){
   cancelAnimationFrame(frame)
   const l=sample.setting/100, solar=Math.min(1,sample.solar/800)
   if(!data||data.room!==room||!animate||small.matches){lamp=l;west=solar}
   const start=performance.now(),l0=lamp,w0=west
   data={room,sample,layer}
   function step(t){
     const a=1-Math.pow(1-Math.min(1,Math.max(0,(t-start)/330)),3)
     lamp=l0+(l-l0)*a
     west=w0+(solar-w0)*a
     draw()
     if(a<1)frame=requestAnimationFrame(step)
   }
   if(l===lamp&&solar===west)draw()
   else frame=requestAnimationFrame(step)
 }
 mesh.addEventListener('webglcontextlost',e=>{e.preventDefault();paint=null;host.dataset.renderer='plan';setTop(true)})
 mesh.addEventListener('webglcontextrestored',()=>{top=false;acquire()})
 new ResizeObserver(draw).observe(host)
 acquire()
 return {sync,draw,reset(){orbit.reset();setTop(false)},switchView:()=>setTop(!top),
   zoom:n=>orbit.zoom(n),turn:n=>orbit.turn(n,0)}
}
