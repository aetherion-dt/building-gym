// Geometry is in IFC metres. Heights, materials, lamp positions and light
// footprints are illustrative. The displayed lux values come from twin.html.
import * as T from '../operations/meeting/three/three.module.min.js'
import {makeStudio} from '../operations/meeting/room.js'

const rad=Math.PI/180
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x))
const pos=([x,y],z)=>new T.Vector3(x,z,-y)
const v=(a,b)=>[b[0]-a[0],b[1]-a[1]]
const dot=([a,b],[c,d])=>a*c+b*d
const point=(a,u,s)=>[a[0]+u[0]*s,a[1]+u[1]*s]
const distance=(a,b)=>Math.hypot(...v(a,b))

// Project the window footprint onto the closest matching boundary. Clip to
// the host wall and merge overlap so a jamb never gets counted twice.
export function partitions(room,windows){
 const poly=room.p
 const area=poly.reduce((s,[x,y],i)=>{
  const [u,w]=poly[(i+1)%poly.length]
  return s+x*w-u*y
 },0)
 const walls=[]
 poly.forEach((a,i)=>{
  const b=poly[(i+1)%poly.length],length=distance(a,b)
  if(length<.01)return
  const u=v(a,b).map(c=>c/length)
  const normal=[u[1]*Math.sign(area),-u[0]*Math.sign(area)]
  walls.push({a,b,length,u,normal,panes:[]})
 })
 for(const win of windows){
  let candidate=null
  for(const wall of walls){
   const along=win.map(p=>dot(v(wall.a,p),wall.u))
   const offset=win.map(p=>Math.abs(dot(v(wall.a,p),wall.normal)))
   const low=Math.max(0,Math.min(...along)),high=Math.min(wall.length,Math.max(...along))
   if(high-low<.3||Math.min(...offset)>.48||Math.max(...offset)>.85)continue
   const score=(high-low)/(1+Math.min(...offset))
   if(!candidate||score>candidate.score)candidate={wall,low,high,score}
  }
  if(candidate)candidate.wall.panes.push([candidate.low,candidate.high])
 }
 for(const w of walls){
  const ranges=[]
  for(const [a,b] of w.panes.sort((a,b)=>a[0]-b[0])){
   const last=ranges.at(-1)
   if(last&&last[1]>=a-.035)last[1]=Math.max(last[1],b)
   else ranges.push([a,b])
  }
  w.panes=ranges
 }
 return walls
}
function cameraFor(room,cam,width,height,focus){
 const points=room.p
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
 const mid=([a,b])=>.5*(a+b)
 const center=[mid([Math.min(...xs),Math.max(...xs)]),mid([Math.min(...ys),Math.max(...ys)])]
 const local=room.id===52
 const target=local?[-.15,.26]:center
 if(focus){
  target[0]=focus[0]+(local?17.15:0)
  target[1]=focus[1]-(local?1.32:0)
 }
 const yaw=(.32-cam.azimuth)/rad,pitch=clamp((.89+cam.elevation)/rad,19,86)
 const c=Math.cos(yaw*rad),s=Math.sin(yaw*rad),r=Math.sin(pitch*rad),q=Math.cos(pitch*rad)
 const up=[-s*r,c*r,q],right=[c,s,0],forward=[-s*q,c*q,-r]
 const ext=points.map(p=>v(center,p))
 const wx=Math.max(...ext.map(([x,y])=>Math.abs(Math.cos(.32)*x+Math.sin(.32)*y)))
 const wy=Math.max(...ext.map(([x,y])=>Math.abs(-Math.sin(.32)*x+Math.cos(.32)*y)))
 const span=focus?[8.6,7.2]:local?[13,11.9]:[2.3*wx+1.3,1.79*wy+3.7]
 const distance=1.9*Math.max(...span)
 const unit=Math.max(.1,cam.scale)*Math.min((width-16)/span[0],(height-8)/span[1])
 const t=[...target,focus?1.48:1.14].map((x,i)=>x+(-cam.dx*right[i]+cam.dy*up[i])/unit)
 return {w:width,h:height,target:t,forward,up,yaw,pitch,distance,lens:distance*unit}
}

function dispose(root){
 const resources=new Set()
 root.traverse(o=>{
  if(o.geometry)resources.add(o.geometry)
  if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map)}
  if(o.isInstancedMesh)o.dispose()
 })
 resources.forEach(x=>x.dispose())
}
function floorMap(room){
 const map=document.createElement('canvas'),g=map.getContext('2d')
 const xs=room.p.map(p=>p[0]),ys=room.p.map(p=>p[1])
 const minX=Math.min(...xs),minY=Math.min(...ys)
 const size=Math.max(Math.max(...xs)-minX,Math.max(...ys)-minY)
 const ratio=Math.min(136,1024/size)
 map.width=map.height=Math.ceil(size*ratio)+2
 const texture=new T.CanvasTexture(map)
 texture.colorSpace=T.SRGBColorSpace
 texture.repeat.set(ratio/map.width,ratio/map.height)
 texture.offset.set(-minX*ratio/map.width,-minY*ratio/map.height)
 texture.anisotropy=4
 let last
 function draw(opts){
  const {power,lux,temp,selected,sky,blind,facing,walls}=opts
  const key=[power,lux,temp,selected,sky.az,sky.clouds,blind,facing].join('/')
  if(last===key)return
  last=key
  g.setTransform(ratio,0,0,-ratio,-minX*ratio,map.height+minY*ratio)
  const sun=sky.altitude>0
  g.fillStyle=sun&&lux.some(Boolean)?'#8598a6':'#455767'
  g.fillRect(minX,minY,size+.05,size+.05)
  // Soft pools are a visual encoding of the controller output.
  function pool(x,y,r,color,a){
   const gradient=g.createRadialGradient(x,y,0,x,y,r)
   gradient.addColorStop(0,color+a+')');gradient.addColorStop(.56,color+a*.48+')')
   gradient.addColorStop(1,color+'0)')
   g.fillStyle=gradient;g.fillRect(x-r,y-r,r*2,r*2)
  }
  g.globalCompositeOperation='screen'
  const tint=temp<3500?'rgba(255,158,63,':temp>4200?'rgba(211,235,255,':'rgba(255,218,146,'
  room.pts.forEach(([x,y],i)=>{
   if(lux[i]>0)pool(x,y,2.96,'rgba(216,241,255,',Math.min(.62,lux[i]/1650))
   if(power[i])pool(x,y,2.12,tint,.96*power[i]/100)
  })
  if(sun&&facing==='ifc'){
   const push=[-Math.sin(sky.az),-Math.cos(sky.az)]
   for(const wall of walls){
    if(dot(wall.normal,push)>=0)continue
    const d=Math.min(15,2.6/Math.tan(sky.altitude))
    for(const [l,h] of wall.panes){
     const a=point(wall.a,wall.u,l),b=point(wall.a,wall.u,h)
     const grad=g.createLinearGradient(...a,...point(a,push,d))
     grad.addColorStop(0,'rgba(255,229,173,'+(.84*blind*(1-sky.clouds)**2)+')')
     grad.addColorStop(1,'rgba(255,225,145,0)')
     g.beginPath()
     for(const p of [a,b,point(b,push,d),point(a,push,d)])g.lineTo(...p)
     g.closePath();g.fillStyle=grad;g.fill()
    }
   }
  }
  g.globalCompositeOperation='source-over'
  g.lineWidth=.009;g.strokeStyle='rgba(34,53,64,.15)'
  const step=.6
  for(let i=0;i<size;i+=step){
   g.beginPath();g.moveTo(minX,minY+i);g.lineTo(minX+size,minY+i)
   g.moveTo(minX+i,minY);g.lineTo(minX+i,minY+size);g.stroke()
  }
  texture.needsUpdate=true
 }
 return {texture,draw}
}
function createRoom(room,level){
 const root=new T.Group(),cube=new T.BoxGeometry()
 const walls=partitions(room,level.win),cuts=[],blinds=[],fixtures=[]
 const materials=new Map()
 function basic(value){
  if(value.isMaterial)return value
  if(!materials.has(value))materials.set(value,new T.MeshStandardMaterial({color:value,roughness:.78}))
  return materials.get(value)
 }
 function box(parent,material,p,z,width,depth,height,yaw=0){
  const mesh=new T.Mesh(cube,basic(material))
  mesh.scale.set(width,height,depth);mesh.position.copy(pos(p,z));mesh.rotation.y=yaw
  parent.add(mesh)
  return mesh
 }
 const outline=new T.Shape(room.p.map(([x,y])=>new T.Vector2(x,y)))
 const base=new T.ExtrudeGeometry(outline,{depth:.22,bevelEnabled:false})
 const slab=new T.Mesh(base,basic('#5d737e'))
 slab.rotation.x=-Math.PI/2;slab.position.y=-.225;root.add(slab)
 const map=floorMap(room)
 const plane=new T.Mesh(new T.ShapeGeometry(outline),new T.MeshBasicMaterial({map:map.texture}))
 plane.rotation.x=-Math.PI/2;root.add(plane)
 const glass=new T.MeshBasicMaterial({color:'#7dd1e0',opacity:.38,transparent:true,depthWrite:false})
 const roller=new T.MeshBasicMaterial({color:'#e9e4d6',opacity:.82,transparent:true,depthWrite:false})
 for(const wall of walls){
  const group=new T.Group()
  root.add(group)
  cuts.push([group,wall.normal])
  const angle=Math.atan2(wall.u[1],wall.u[0])
  function segment(parent,a,b,bottom,top,material,depth=.122){
   if(b-a<.01)return
   return box(parent,material,point(wall.a,wall.u,(a+b)/2),.5*(bottom+top),b-a,depth,top-bottom,angle)
  }
  segment(root,0,wall.length,0,.125,'#748c9b')
  let at=0
  for(const [l,h] of wall.panes){
   segment(group,at,l,.125,2.94,'#d7dfe3')
   segment(group,l,h,.125,.78,'#afbfca')
   segment(group,l,h,2.61,2.94,'#d9e2e5')
   segment(group,l,h,.78,2.61,glass,.044)
   segment(group,l,h,.75,.84,'#345262',.19)
   segment(group,l,h,2.56,2.64,'#345262',.19)
   const blind=segment(group,l,h,1.61,2.61,roller,.055)
   if(blind)blinds.push(blind)
   const cells=Math.ceil((h-l)/1.2)
   for(let j=0;j<=cells;j++){
    const x=l+(h-l)*j/cells
    segment(group,x-.029,x+.029,.75,2.62,'#365667',.15)
   }
   segment(root,l,h,.125,.16,'#55afc2',.154)
   at=h
  }
  segment(group,at,wall.length,.125,2.94,'#d7dfe3')
  segment(group,0,wall.length,2.94,2.98,'#ffffff',.15)
 }
 const tube=new T.CylinderGeometry(.165,.93,2.51,20,1,true)
 const ring=new T.Mesh(new T.TorusGeometry(.72,.024,8,40),new T.MeshBasicMaterial({color:'#0dd5bf'}))
 ring.rotation.x=Math.PI/2;root.add(ring)
 for(const p of room.pts){
  const panel=new T.MeshBasicMaterial()
  const housing=box(root,'#344656',p,2.56,1.026,.31,.082)
  box(root,panel,p,2.608,.959,.253,.02)
  box(root,panel,p,2.511,.966,.277,.025)
  const volume=new T.Mesh(tube,new T.ShaderMaterial({
   transparent:true,depthWrite:false,
   uniforms:{opacity:{value:0},lightColor:{value:new T.Color()}},
   vertexShader:'varying float t;void main(){t=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying float t;uniform vec3 lightColor;uniform float opacity;void main(){gl_FragColor=vec4(lightColor,opacity*(.16+.72*pow(t,4.)));}'
  }))
  volume.position.copy(pos(p,1.26))
  root.add(volume)
  fixtures.push({housing,panel,volume})
 }
 const selectedMat=basic('#04acaf'),idleMat=basic('#344656')
 return {root,update(opts,camera){
  const {temp,power,selected,blind}=opts
  map.draw({...opts,walls})
  const tone=temp<3500?'#ffb451':temp>4200?'#d7eeff':'#ffdf9c'
  for(const [i,{panel,volume,housing}] of fixtures.entries()){
   const n=power[i]/100
   panel.color.set('#55697c').lerp(new T.Color(tone),n)
   volume.material.uniforms.lightColor.value.set(tone)
   volume.material.uniforms.opacity.value=(i===selected?.87:.49)*n
   volume.visible=n>0
   housing.material=i===selected?selectedMat:idleMat
  }
  ring.position.copy(pos(room.pts[selected],.05))
  for(const b of blinds){
   b.visible=blind<.98
   b.scale.y=1.8*(1-blind)
   b.position.y=2.57-b.scale.y*.5
  }
  for(const [g,n] of cuts)g.visible=dot(n,camera.forward)>.005
 },dispose(){
  dispose(root);materials.forEach(q=>q.dispose())
 }}
}
function renderer(canvas){
 const engine=new T.WebGLRenderer({antialias:true,alpha:true,canvas,powerPreference:'low-power'})
 engine.setPixelRatio(Math.min(devicePixelRatio||1,2))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(38,1,.035,400)
 const light=new T.HemisphereLight('#fff8ea','#99acbf',1)
 const sun=new T.DirectionalLight('#ffe4c1',2)
 scene.add(light,sun)
 let data,last,width,height
 function draw(level,room,view,opts){
  if(!data||last!==room.id){
   if(data){scene.remove(data.root);data.dispose()}
   data=createRoom(room,level)
   scene.add(data.root)
   last=room.id
  }
  const {w,h,lens,up,forward,target,distance}=view,{sky}=opts
  if(w!==width||h!==height){engine.setSize(w,h,false);width=w;height=h}
  camera.position.copy(pos(target,target[2])).addScaledVector(pos(forward,forward[2]),-distance)
  camera.up.copy(pos(up,up[2]));camera.lookAt(pos(target,target[2]))
  camera.aspect=w/h;camera.fov=2*Math.atan(h/(2*lens))/rad;camera.updateProjectionMatrix()
  const direct=Math.max(0,Math.sin(sky.altitude))*(1-sky.clouds)
  const lamp=opts.power.reduce((s,x)=>s+x,0)/opts.power.length/100
  light.intensity=.86+lamp+direct
  sun.intensity=.6+direct*1.75
  sun.position.set(Math.sin(sky.az),Math.max(.3,Math.sin(sky.altitude)),-Math.cos(sky.az))
  data.update(opts,view)
  engine.render(scene,camera)
  return room.pts.map(p=>[2.61,.05].flatMap(z=>{
   const q=pos(p,z).project(camera)
   return [(q.x+1)*w/2,(1-q.y)*h/2]
  }))
 }
 return {draw}
}
export function createViewer(update){
 let meeting,space
 const build=fn=>{
  const canvas=document.createElement('canvas')
  const view={canvas,model:fn(canvas),lost:false}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();view.lost=true;update()})
  canvas.addEventListener('webglcontextrestored',()=>{view.lost=false;update()})
  return view
 }
 return function(g,w,h,cam,level,room,opts){
  if(w<40||h<60)return null
  const view=cameraFor(room,cam,w,h,opts.focus)
  let projected,canvas
  if(room.id===52){
   if(!meeting)meeting=build(c=>makeStudio(c,{...room,fixtureHeight:2.6,fixtures:room.pts.length}))
   if(meeting.lost)return null
   const {sky,selected,power,lux}=opts
   const frame={
    sky:{az:sky.az/rad,altitude:sky.altitude/rad,cover:sky.clouds*100,light:Math.max(0,Math.sin(sky.altitude))},
    count:0,ach:0,lightsOnly:true,blind:opts.blind,manualBearing:opts.facing!=='ifc',temp:opts.temp,
    points:power.map(output=>({output})),power:{lights:.3*power.reduce((s,x)=>s+x,0)},
    illuminance:lux[selected],t:opts.hour
   }
   canvas=meeting.canvas
   projected=meeting.model.draw(view,frame,selected,'light',0)
  }else{
   if(!space)space=build(renderer)
   if(space.lost)return null
   canvas=space.canvas
   projected=space.model.draw(level,room,view,opts)
  }
  g.drawImage(canvas,0,0,w,h)
  return projected.map(([u,v,a=u,b=v],i)=>({u,v,a,b,i}))
 }
}
