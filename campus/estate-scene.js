// A schematic campus. The facade encodes zone-level status, the floor cut
// exposes all 200 individual lamp outputs on the currently selected storey.
import * as T from '../operations/meeting/three/three.module.min.js'

const xyz=(x,y,z)=>new T.Vector3(x,z,-y)
const unit=new T.BoxGeometry()
const pi=Math.PI
const basic=(color,extra)=>new T.MeshBasicMaterial({color,...extra})
function batches(parent,geo,material,parts){
 const mesh=new T.InstancedMesh(geo,material,parts.length)
 const matrix=new T.Matrix4()
 parts.forEach(([x,y,z,w,d,h],i)=>{
  matrix.makeScale(w,h,d).setPosition(x,z,-y)
  mesh.setMatrixAt(i,matrix)
 })
 parent.add(mesh)
 return mesh
}
function makeParts(){
 const list=new Map()
 function add(group,color,p){
  if(!list.has(group))list.set(group,new Map())
  const rows=list.get(group)
  if(!rows.has(color))rows.set(color,[])
  rows.get(color).push(p)
 }
 const finish=()=>{
  for(const [group,rows] of list)for(const [c,a] of rows){
   const m=batches(group,unit,new T.MeshStandardMaterial({color:c,roughness:.72}),a)
   m.receiveShadow=m.castShadow=true
  }
 }
 return {add,finish}
}
const steel='#6f8790',trim='#e4ece9'
const paint=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t)
const nightBase='#162b42'
function ground(parent,add){
 add(parent,'#a3b3b8',[0,0,-2.55,348,155,4.9])
 add(parent,'#d4def0',[0,0,-1.05,352,159,1.2])
 for(const z of [-63,64]){
  add(parent,'#6e8795',[0,z,.08,343,13,.24])
  for(let x=-166;x<=166;x+=6)add(parent,'#d8e3df',[x,z,.22,3,.3,.03])
 }
 for(const x of [-46,45]){
  add(parent,'#718c9b',[x,0,.06,14,129,.26])
  for(let y=-53;y<=53;y+=6)add(parent,'#c2d3d1',[x,y,.22,.4,3,.07])
  for(let i=-4;i<=4;i++)for(const dir of [-1,1])add(parent,'#d2dfdc',[x+1.5*i,dir*52,.25,.77,4,.06])
 }
 const trees=[],shrubs=[]
 for(const [k,,x,y] of Estate.buildings){
  add(parent,'#cbd5d3',[x,0,.1,k==='B'?73:79,104,.3])
  add(parent,'#a7b9b9',[x,y,.42,69,44,.6])
  for(const dir of [-1,1]){
   const yy=y>0?-36:36
   add(parent,'#97b9a2',[x+dir*17,yy,.32,26,18,.22])
   for(let j=0;j<5;j++)for(const sign of [-1,1]){
    const xx=x+dir*(7+j*5),v=yy+sign*5
    const z=2.25+.65*Math.sin(j+xx*.19+sign)
    add(parent,'#5a7168',[xx,v,z*.68,.66,.66,z*1.44])
    trees.push([xx,v,z*1.71,1.75,1.75,z+.43])
   }
   for(let i=-7;i<8;i++)shrubs.push([x+dir*36,i*6,1.23,1.52,2.4,1.43])
  }
  add(parent,'#609b9b',[x,0,.55,4.9,99,.21])
 }
 const leaves=new T.IcosahedronGeometry(1,0)
 for(const [parts,c] of [[trees,'#3d8c77'],[shrubs,'#408675']]){
  const m=batches(parent,leaves,new T.MeshStandardMaterial({color:c}),parts)
  m.castShadow=true
 }
}
function skyline(parent){
 const {add,finish}=makeParts()
 ground(parent,add)
 const panes=[],cells=[],roofs=[],towers=[]
 const pitch=Estate.story
 for(const [k,count,x,y] of Estate.buildings){
  const height=count*pitch+1.2
  roofs.push([k,x,y,height+10])
  const hit=new T.Mesh(unit,basic('white',{visible:false}))
  hit.scale.set(60,count*pitch,35)
  hit.position.copy(xyz(x,y,height/2))
  hit.userData={k,count};towers.push(hit);parent.add(hit)
  add(parent,'#2b4759',[x,y,height/2,59.7,34.45,height])
  add(parent,trim,[x,y,1.1,62,37,1.8])
  for(let f=1;f<=count;f++){
   const z=(f-.5)*pitch+1.2
   add(parent,f%8===0?trim:steel,[x,y,z+pitch*.43,60.8,35.4,f%8===0?.8:.34])
   for(const sign of [-1,1]){
    for(let j=0;j<6;j++){
     const px=x+(j-2.5)*10
     panes.push([px,y+sign*17.34,z,9.55,.13,2.85])
     cells.push([k,f,3*j+(sign>0?1:3)])
    }
    for(let j=0;j<3;j++){
     panes.push([x+sign*29.92,y+(j-1)*11.4,z,.16,10.85,2.85])
     cells.push([k,f,3*(j+(sign>0?3:0))+2])
    }
   }
  }
  for(let i=0;i<=24;i++){
   for(const s of [-1,1])add(parent,i%4?steel:trim,[x-30+i*2.5,y+s*17.55,height/2,i%4?.28:.46,.45,height])
  }
  for(let i=0;i<=12;i++){
   for(const s of [-1,1])add(parent,i%4?steel:trim,[x+s*30.13,y-17.1+i*2.85,height/2,.56,i%4?.28:.55,height])
  }
  add(parent,trim,[x,y,height,62,36.6,1.22])
  add(parent,'#bdcece',[x,y,height+.8,60,34,.84])
  add(parent,'#708994',[x-7,y+3,height+3.1,20,13,5])
  for(let a=0;a<3;a++){
   add(parent,'#314e60',[x-13+6*a,y+3,height+5.56,4.6,6,.95])
   for(let j=0;j<5;j++)add(parent,'#9bafb5',[x-13+6*a,y+1+j,height+6.09,4.5,.4,.12])
  }
  for(let j=-2;j<3;j++)for(let i=-1;i<2;i++)
   add(parent,'#36596a',[x+16+i*6.3,y+5.8*j,height+1.65,6,5.4,.8])
  add(parent,'#c0d1d0',[x+18,y-17.42,height/2,4.7,1.75,height+4])
 }
 finish()
 const lights=batches(parent,unit,basic('#ffffff'),panes)
 const band=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(62.5,3.55,37)),new T.LineBasicMaterial({color:0x10ffe4,depthTest:false,transparent:true,opacity:.96}))
 band.renderOrder=8;parent.add(band)
 const highlight=new T.Mesh(unit,basic('#08d6b8',{transparent:true,opacity:.64,depthWrite:false}))
 highlight.scale.set(62.4,3.02,37.2);parent.add(highlight)
 const cache=cells.map(([b,f,z])=>Estate.shift(b,f,z))
 let stamp
 return {towers,roofs,lights,cache,update(day,selected){
  const [, ,cx,cy]=Estate.buildings.find(t=>t[0]===selected.b)
  band.position.copy(xyz(cx,cy,(selected.f-.5)*pitch+1.2));highlight.position.copy(band.position)
  if(stamp===day)return
  stamp=day
  const outside=day.hour<7||day.hour>=19?nightBase:'#46768a'
  cache.forEach((id,i)=>{
   const r=day.index.get(id)
   lights.setColorAt(i,r.failed.length?new T.Color('#ff7356'):r.people===null?new T.Color('#ad94f3'):paint(outside,'#ffe7a5',r.level/100))
  })
  lights.instanceColor.needsUpdate=true
 }}
}
function floor(parent){
 const {add,finish}=makeParts()
 const board=basic('#fff')
 const tiles=[],wells=[],lampPoints=[],lampTrim=[],heights=[],targets=[]
 const sample=campus({building:'A'}).rows.slice(0,18)
 add(parent,'#8197a1',[0,0,-.36,55,28,.6])
 add(parent,'#d5e2e1',[0,0,-.12,54.6,27.6,.24])
 for(const [i,r] of sample.entries()){
  const {x,y,lamps}=Estate.floorLayout(r)
  tiles.push([x,y,.024,8.85,8.85,.042])
  const hit=new T.Mesh(unit,basic('white',{visible:false}))
  hit.scale.set(8.86,.13,8.86);hit.position.copy(xyz(x,y,.072))
  hit.userData={index:i};parent.add(hit);targets.push(hit)
  for(const p of lamps){
   lampPoints.push([p.x,p.y,2.73,1.31,.426,.105])
   lampTrim.push([p.x,p.y,2.7,1.48,.58,.15])
   wells.push([p.x,p.y,.102,1.045,1.045,.07])
   heights.push({index:i,lamp:p.index,x:p.x,y:p.y})
  }
  if(i<12){
   for(const col of [-2.04,2.04]){
    add(parent,'#c1ac8d',[x+col,y,.74,1.43,5.91,.142])
    for(const side of [-1,1]){
     add(parent,steel,[x+col,y+side*2.84,.36,1.21,.155,.69])
     for(let k=-1;k<=1;k++){
      add(parent,'#52707a',[x+col+.91*side,y+k*1.86,.38,.54,.51,.36])
      add(parent,'#254052',[x+col+.26*side,y+k*1.86,1.03,.16,.56,.438])
     }
    }
   }
  }else{
   add(parent,'#cab599',[x,y,.72,4.45,1.7,.144])
   for(const sign of [-1,1]){
    add(parent,steel,[x+sign*1.61,y,.34,.32,1.12,.71])
    for(let c=-1;c<=1;c++)add(parent,'#49697d',[x+c*1.5,y+sign*1.31,.4,.7,.63,.5])
   }
  }
 }
 for(let i=0;i<7;i++)add(parent,'#e4eceb',[-27+i*9,0,.36,.19,27,.72])
 for(let j=0;j<4;j++)add(parent,'#e4eceb',[0,-13.5+j*9,.36,54,.22,.72])
 // Clerestory along the window edge.
 for(let i=0;i<=27;i++)add(parent,steel,[-27+2*i,13.54,1.52,.112,.31,3])
 add(parent,steel,[0,13.54,3.06,54,.32,.17])
 add(parent,'#94d2db',[0,13.53,.81,54,.21,.3])
 finish()
 const fronts=batches(parent,unit,board,tiles)
 const trimL=batches(parent,unit,basic('#344f59'),lampTrim)
 const fixtures=batches(parent,unit,basic('#fff'),lampPoints)
 trimL.castShadow=true
 const shell=new T.CylinderGeometry(.24,1.25,2.61,12,1,true)
 const lightWash=batches(parent,shell,basic('#fff6a8',{transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide}),wells)
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(8.69,.28,8.69)),new T.LineBasicMaterial({color:0x006f68,depthTest:false,transparent:true}))
 outline.renderOrder=12;parent.add(outline)
 const fault=basic('#f84d23')
 const hoop=new T.Mesh(new T.TorusGeometry(.84,.092,6,32),fault)
 hoop.rotation.x=pi/2;parent.add(hoop)
 return {targets,heights,update(day,selected,lamp){
  const {rows}=day.floors.get(selected.id.slice(0,4))
  const chosen=Estate.floorLayout(selected)
  outline.position.copy(xyz(chosen.x,chosen.y,.77))
  const position=chosen.lamps[lamp]
  hoop.position.copy(xyz(position.x,position.y,2.83))
  fault.color.set(position.failed?'#ff5036':'#008270')
  let k=0
  for(const [i,r] of rows.entries()){
   fronts.setColorAt(i,new T.Color(r.id===selected.id?'#95ebda':r.people===null?'#c0b1ef':r.failed.length?'#ffd3bc':r.level>0?'#dfdcd2':'#a7bcc6'))
   for(const p of Estate.floorLayout(r).lamps){
    const q=p.value/100
    fixtures.setColorAt(k,p.failed?new T.Color('#ff572c'):paint('#4c6275','#fff1b6',q))
    const size=q>0?1:0
    lightWash.setMatrixAt(k,new T.Matrix4().makeScale(size,size,size).setPosition(p.x,1.4,-p.y))
    lightWash.setColorAt(k,p.failed?new T.Color('#ff642e'):new T.Color(q,q*.85,q*.45))
    k++
   }
  }
  fronts.instanceColor.needsUpdate=fixtures.instanceColor.needsUpdate=true
  lightWash.instanceMatrix.needsUpdate=lightWash.instanceColor.needsUpdate=true
  lightWash.frustumCulled=false
 }}
}

export function makeEstate(canvas,onPick,label){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const camera=new T.PerspectiveCamera(40,1,.15,3200),ray=new T.Raycaster()
 const world=new T.Scene(),city=new T.Group(),level=new T.Group()
 const ambient=new T.HemisphereLight(0xfffaf0,0xc5ddff,1.9)
 const sun=new T.DirectionalLight(0xfffff5,2.6)
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 world.add(ambient,sun,city,level)
 const blocks=skyline(city),rooms=floor(level)
 let orbit,scope,day,row,number,last='',lightKey='',tracked=false
 const setHome=()=>{
  orbit?.dispose()
  const wide=scope==='blocks'
  const range=wide?199:36
  Object.assign(sun.shadow.camera,{near:.1,far:range*6,left:-range,right:range,bottom:-range,top:range})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=wide?.43:.065
  sun.shadow.bias=-.00035
  city.visible=wide;level.visible=!wide
  const compact=canvas.clientWidth<600
  const home=wide?
   {target:[0,0,69],yaw:17,pitch:21,span:compact?[405,301]:[367,264],distance:618,panLimit:155,minPitch:6}:
   {target:[0,0,1.26],yaw:19,pitch:56,span:compact?[67,57]:[63,48],distance:107,panLimit:27,minPitch:12,minZoomFactor:.205}
  orbit=createOrbit(canvas,{...home,perspective:true,fullTouch:true,onReset:()=>{tracked=false}},draw,(_,p)=>pick(...p))
 }
 function pick(x,y){
  const v=orbit.view()
  ray.setFromCamera({x:x*2/v.w-1,y:1-y*2/v.h},camera)
  if(scope==='blocks'){
   const pane=ray.intersectObject(blocks.lights,false)[0]
   const cast=ray.intersectObjects(blocks.towers,false)[0]
   if(pane&&(!cast||pane.distance<=cast.distance+1.5)){
    const [b,f,z]=blocks.cache[pane.instanceId].split('-')
    return onPick(b,+f,+z)
   }
   if(!cast)return
   const {k,count}=cast.object.userData
   return onPick(k,Math.min(count,Math.max(1,Math.ceil((cast.point.y-1.2)/Estate.story))))
  }
  let near=Infinity,point
  for(const t of rooms.heights){
   const [cx,cy,d]=v.project([t.x,t.y,2.73]),gap=Math.hypot(cx-x,cy-y)
   if(d>0&&gap<Math.min(near,Math.max(8,.74*v.lens/d))){near=gap;point=t}
  }
  if(point)return onPick(row.b,row.f,point.index+1,point.lamp)
  const hit=ray.intersectObjects(rooms.targets,false)[0]
  if(hit)onPick(row.b,row.f,hit.object.userData.index+1)
 }
 function draw(){
  if(!day||!canvas.clientWidth||!canvas.clientHeight)return
  const v=orbit.view()
  const size=[v.w,v.h,window.devicePixelRatio].join('/')
  if(last!==size){
   last=size
   renderer.setPixelRatio(Math.min(2,devicePixelRatio))
   renderer.setSize(v.w,v.h,false)
  }
  const center=xyz(...v.target)
  camera.position.copy(center).addScaledVector(xyz(...v.forward),-v.distance)
  camera.up.copy(xyz(...v.up));camera.lookAt(center)
  camera.aspect=v.w/v.h;camera.fov=360/pi*Math.atan(v.h/(2*v.lens))
  camera.updateProjectionMatrix()
  renderer.render(world,camera)
  if(scope==='blocks'){
   for(const [b,...p] of blocks.roofs)label(b,...v.project(p))
  }else{
   const p=Estate.floorLayout(row).lamps[number]
   label(row.b,...v.project([p.x,p.y,2.85]))
  }
 }
 function focus(){
  if(scope!=='level')return
  tracked=true
  const {x,y}=Estate.floorLayout(row)
  orbit.focus(x,y,.265)
 }
 function show(mode,s,r,lamp){
  const changed=row?.id!==r.id
  day=s;row=r;number=lamp
  if(scope!==mode){scope=mode;tracked=false;setHome()}
  else if(changed&&tracked)focus()
  const wide=scope==='blocks'
  const stamp=[scope,day.hour,day.cloud].join('/')
  // Camera movement leaves the sun and occluders stationary.
  if(stamp!==lightKey){
   lightKey=stamp
   renderer.shadowMap.needsUpdate=true
  }
  const t=(day.hour-6)*pi/12,altitude=Math.max(0,Math.sin(t))
  const daylight=altitude*(s.cloud?.53:1)
  const range=wide?370:83
  sun.position.set(Math.cos(t)*range,(altitude+.38)*range,.42*range)
  ambient.intensity=(wide?.9:1.6)+daylight*1.04
  sun.intensity=.54+2.16*daylight
  sun.color.set(altitude===0?'#afcafa':altitude<.45?'#ffd19b':'#fffcf4')
  if(wide)blocks.update(day,row)
  else rooms.update(day,row,lamp)
  draw()
 }
 return {show,draw,focus,zoom:k=>orbit.zoom(k),reset:()=>{tracked=false;orbit.reset()},turn:()=>orbit.turn(-30,0)}
}
