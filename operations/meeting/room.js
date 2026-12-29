// A cutaway of R52. Local axes are east, north and up in metres. Geometry
// provenance and the boundary between surveyed and illustrative data: ../NOTICE.md.
import * as T from './three/three.module.min.js'
const pi=Math.PI,rad=pi/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const xyz=(x,y,h)=>new T.Vector3(x,h,-y)
const point=([x,y])=>[x+17.15,y-1.32]
const at=(p,h)=>xyz(...point(p),h)
function surfaceTexture(kind){
 const c=document.createElement('canvas')
 c.width=c.height=512
 const g=c.getContext('2d')
 let seed=91
 function random(){seed=seed*16807%2147483647;return seed/2147483647}
 if(kind==='oak'){
  g.fillStyle='#ddbd8e';g.fillRect(0,0,512,512)
  for(let row=0;row<16;row++){
   const y=row*32,shift=Math.round(random()*260)
   for(let x=-shift;x<512;x+=264){
    g.fillStyle='hsl('+(32+random()*5)+' 40% '+(73+random()*8)+'%)'
    g.fillRect(x,y,263,31.6)
    g.strokeStyle='#76492140';g.lineWidth=.65;g.strokeRect(x,y,264,32)
    for(let n=0;n<65;n++){
     g.fillStyle=random()>.5?'#fff4c817':'#6b4f2614'
     g.fillRect(x+random()*146,y+random()*31,random()*112,.5)
    }
   }
  }
 }else if(kind==='rug'){
  g.fillStyle='#b8b4a9';g.fillRect(0,0,512,512)
  for(let i=0;i<46000;i++){
   g.fillStyle=i%2?'#21314421':'#fff8e73d';g.fillRect(random()*512,random()*512,1.3,2)
  }
  for(let i=0;i<512;i+=64){g.fillStyle='#fff7e516';g.fillRect(i,0,1,512)}
 }else if(kind==='shadow'||kind==='halo'){
  const a=g.createRadialGradient(256,256,0,256,256,256)
  const dark=kind==='shadow'
  a.addColorStop(0,dark?'#191c22c0':'#fff2c6fa')
  a.addColorStop(.45,dark?'#27293172':'#ffe4a891')
  a.addColorStop(1,dark?'#33333300':'#ffeac100')
  g.fillStyle=a;g.fillRect(0,0,512,512)
 }else if(kind==='marker'){
  g.strokeStyle='#265358';g.lineWidth=12;g.lineCap='round'
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   g.beginPath();g.moveTo(30+i*110,100+j*88);g.lineTo(91+i*110,100+j*88);g.stroke()
  }
 }else if(kind==='monitor'){
  g.fillStyle='#123b43';g.fillRect(0,0,512,512)
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
export function makeStudio(canvas,room){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.setClearColor(0,0)
 const camera=new T.PerspectiveCamera(35,1,.1,140)
 const scene=new T.Scene()
 const studio=new T.Group();scene.add(studio)
 const mats=new Map(),textures=new Map()
 function tex(k){
  if(!textures.has(k))textures.set(k,surfaceTexture(k))
  return textures.get(k)
 }
 function mat(color){
  if(color.isMaterial)return color
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.87}))
  return mats.get(color)
 }
 const cube=new T.BoxGeometry(1,1,1),ball=new T.SphereGeometry(1,14,10)
 const round=new T.CylinderGeometry(1,1,1,16)
 const flat=new T.PlaneGeometry(1,1)
 const edgeGeo=new T.CylinderGeometry(1,1,1,8)
 const zaxis=new T.Vector3(0,1,0)
 function mesh(o,geo,m,x,y,h,w,d,z,cast=true){
  const a=new T.Mesh(geo,mat(m))
  a.position.set(x,h,-y);a.scale.set(w,z,d);a.castShadow=cast;a.receiveShadow=true;o.add(a)
  return a
 }
 const box=(o,m,...v)=>mesh(o,cube,m,...v)
 const orb=(o,m,...v)=>mesh(o,ball,m,...v)
 const cyl=(o,m,x,y,h,r,z)=>mesh(o,round,m,x,y,h,r,r,z)
 function group(o,x=0,y=0,z=0,a=0){
  const q=new T.Group();q.position.set(x,z,-y);q.rotation.y=a;o.add(q);return q
 }
 function rod(o,m,start,end,r){
  const a=xyz(...start),b=xyz(...end)
  const v=b.clone().sub(a)
  const q=mesh(o,edgeGeo,m,0,0,0,r,r,v.length())
  q.position.copy(b).add(a).multiplyScalar(.5)
  q.quaternion.setFromUnitVectors(zaxis,v.normalize())
  return q
 }
 function decal(o,k,x,y,z,w,d,opacity){
  const m=new T.MeshBasicMaterial({transparent:true,map:tex(k),opacity,depthWrite:false})
  const q=mesh(o,flat,m,x,y,z,w,1,d,false)
  q.rotation.x=-pi/2;q.receiveShadow=false
  return q
 }
 function rounded(o,color,x,y,z,w,d,h,r){
  const a=w/2,b=d/2
  const shape=new T.Shape()
  shape.moveTo(-a+r,-b);shape.lineTo(a-r,-b);shape.quadraticCurveTo(a,-b,a,-b+r)
  shape.lineTo(a,b-r);shape.quadraticCurveTo(a,b,a-r,b);shape.lineTo(-a+r,b)
  shape.quadraticCurveTo(-a,b,-a,b-r);shape.lineTo(-a,-b+r);shape.quadraticCurveTo(-a,-b,-a+r,-b)
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelThickness:.008,bevelSize:.009,bevelSegments:2,curveSegments:6})
  const q=mesh(o,geo,color,x,y,z,1,1,1)
  q.rotation.x=-pi/2
  return q
 }
 const floorPts=room.p.map(point)
 const outline=new T.Shape(floorPts.map(([x,y])=>new T.Vector2(x,y)))
 const slab=(m,z,h)=>{
  const geo=new T.ExtrudeGeometry(outline,{depth:h,bevelEnabled:false})
  const it=mesh(studio,geo,m,0,0,z,1,1,1,false)
  it.rotation.x=-pi/2
  return it
 }
 const oak=tex('oak');oak.repeat.set(.305,.305)
 slab('#44535a',-.22,.18);slab(new T.MeshStandardMaterial({map:oak}),-.047,.047)
 const wood='#d7b187',ink='#273941',metal='#607581',wall='#f1eee6',trim='#fcfaf1'
 const legs='#3b4d53',chalk='#e8ece9'
 // Low thresholds remain at the cut edges. The north partition and glazing
 // open on approach, allowing an unobstructed view from either side.
 const shells=[]
 function panel(x,y,w,d,normal){
  const top=group(studio)
  box(studio,'#c1c7c4',x,y,.092,w,d,.184)
  box(top,wall,x,y,1.36,w,d,2.54)
  box(top,trim,x,y,2.65,w+.015,d+.015,.065)
  boxesTrim(top,x,y,w,d)
  shells.push({top,normal})
  return top
 }
 function boxesTrim(g,x,y,w,d){
  box(g,'#98a4a2',x,y,.115,w+.016,d+.016,.2)
 }
 const back=panel(-1.435,2.57,4.9,.145,[0,1])
 const east=panel(4.02,-.51,.155,5.8,[1,0])
 panel(4.02,3.64,.155,2.46,[1,0])
 panel(2.43,5.4,3.31,.14,[0,1])
 panel(.97,4.76,.14,1.37,[-1,0])
 panel(.97,2.69,.14,.25,[-1,0])
 // Entrance along the south wall and a second opening in the return.
 function rail(x,y,w,d){
  box(studio,'#d6dbd8',x,y,.078,w,d,.16)
  box(studio,'#f1f3f2',x,y,.169,w,d,.035)
 }
 rail(-.81,-3.41,6.42,.15);rail(3.93,-3.41,.2,.15)
 const glass=group(studio,-4.055,-3.41,0,-Math.atan2(.47,5.83))
 const glazing=new T.MeshPhysicalMaterial({color:'#a6daea',transparent:true,opacity:.17,roughness:.14,depthWrite:false})
 const windows=group(glass)
 shells.push({top:windows,normal:[-1,0]})
 box(glass,'#a3babe',0,2.95,.105,.21,5.95,.21)
 box(windows,'#d8e0df',0,2.95,.36,.17,5.95,.71)
 box(windows,trim,.021,2.95,.725,.25,5.94,.067)
 box(windows,glazing,0,2.94,1.68,.02,5.68,1.83,false)
 box(windows,ink,0,2.95,2.65,.15,5.95,.11)
 for(let k=0;k<7;k++){
  box(windows,ink,0,k*.974,1.7,.081,k%3===0?.105:.048,1.9)
 }
 box(windows,metal,0,2.93,2.22,.075,5.86,.04)
 const shade=box(windows,'#d7dfdf',.132,2.93,1.68,.028,5.85,1)
 const hem=box(windows,'#537780',.14,2.93,2.58,.046,5.87,.046)
 const pleats=Array.from({length:12},(_,i)=>box(windows,'#afbfbe',.149,2.93,2.55-i*.14,.009,5.84,.009))
 const moving=new Set([shade,hem,...pleats])
 shade.visible=false
 // A clerestory, door jamb and small bench in the return.
 box(east,ink,3.916,.82,1.54,.04,1.98,.91)
 box(east,'#dfe6e2',3.887,.82,1.54,.04,1.92,.85)
 for(let j=0;j<3;j++)for(let k=0;k<2;k++){
  box(east,['#f0ac52','#78bfb0','#499c97'][j],3.845,.32+j*.46,1.37+k*.3,.032,.21,.155)
 }
 for(let j=0;j<3;j++){
  box(back,wood,-3.28+j*.098,2.461,1.35,.049,.07,2.53)
  box(back,wood,.41+j*.098,2.461,1.35,.049,.07,2.53)
 }
 const screen=new T.MeshBasicMaterial({map:tex('monitor')})
 let displayed
 function board(frame){
  const power=Math.round(frame.power.lights),ppm=Math.round(frame.air)
  const key=[power,ppm,frame.count,frame.t,frame.illuminance].join('-')
  if(key===displayed)return
  displayed=key
  const g=screen.map.image.getContext('2d')
  g.fillStyle='#143539';g.fillRect(0,0,512,512)
  g.fillStyle='#bce6dd';g.font='600 54px system-ui';g.fillText('R52',28,67)
  g.fillStyle='#fff';g.font='650 76px system-ui';g.fillText(power+' W',28,168)
  g.font='500 39px system-ui';g.fillText(frame.lightsOnly?frame.illuminance+' lx':ppm+' ppm',277,158,213)
  frame.points.forEach(({output},i)=>{
   const x=29+i*66
   g.fillStyle='#2e5052';g.fillRect(x,216,50,196)
   g.fillStyle=output>=90?'#f8bb6c':'#66d6bb';g.fillRect(x,412-output*1.96,50,output*1.96)
   g.fillStyle='#c0dbd5';g.font='500 38px system-ui';g.fillText('L'+(i+1),x+3,467)
  })
  screen.map.needsUpdate=true
 }

 box(back,'#22353b',-1.39,2.43,1.48,2.65,.14,1.43)
 box(back,screen,-1.39,2.344,1.48,2.54,.026,1.32,false)
 box(back,'#3a4d54',-1.39,2.32,.695,.88,.12,.065)
 box(back,wood,-1.39,2.2,.47,2.99,.49,.1)
 for(const x of [-2.62,-.16])box(back,ink,x,2.17,.21,.067,.35,.42)
 const vent=group(back,-1.39,2.462,2.402)
 box(vent,'#fdfcf9',0,-.011,0,1.86,.14,.24)
 for(let j=0;j<3;j++)box(vent,metal,0,-.087,-.056+j*.049,1.65,.016,.018)
 const bench=group(studio,2.46,4.62)
 rounded(bench,wood,0,0,.25,1.93,.72,.15,.1)
 rounded(bench,'#60736d',0,0,.41,1.86,.7,.13,.1)
 for(const x of [-.69,.69])box(bench,legs,x,0,.13,.06,.55,.26)
 function fern(x,y,h){
  const pot=group(studio,x,y)
  decal(pot,'shadow',0,0,.007,.98,.85,.58)
  cyl(pot,'#bb7549',0,0,.245,.26,.49)
  cyl(pot,'#f6d8a9',0,0,.468,.28,.064)
  cyl(pot,'#43352b',0,0,.511,.237,.025)
  for(let i=0;i<14;i++){
   const angle=i*2.4,length=h*(.34+.039*i)
   const ray=group(pot,0,0,.525,angle)
   rod(ray,'#517840',[0,0,0],[.22,0,length*.71],.011)
   const leaf=orb(ray,['#307665','#4b8963','#63894b','#86a969'][i%4],.26,0,length*.8,.109,.069,.33)
   leaf.rotation.z=-.45-.55*Math.sin(i*2.2)
  }
 }
 fern(-3.23,1.84,1.5);fern(3.49,4.72,1.22);fern(-3.23,-2.86,.78)
 const rug=tex('rug');rug.repeat.set(.79,.79)
 rounded(studio,new T.MeshStandardMaterial({map:rug}),-.28,-.59,.012,5.23,3.49,.012,.27)
 const table=group(studio,-.28,-.59)
 decal(table,'shadow',0,0,.045,5.6,2.45,.67)
 for(let i of [-1.44,1.44]){
  box(table,legs,i,0,.386,.18,.91,.71)
  box(table,metal,i,0,.078,.3,1.15,.068)
 }
 rounded(table,'#835830',0,0,.713,3.9,1.48,.046,.53)
 rounded(table,'#e2bd8f',0,0,.753,3.9,1.48,.035,.53)
 rounded(table,ink,0,0,.795,1.55,.132,.006,.055)
 for(const i of [-1,1]){
  cyl(table,metal,i*.94,0,.814,.069,.04)
  cyl(table,'#457279',i*.94,0,.841,.047,.023)
 }
 // Chairs face the centre. The front of a seated attendee faces local north.
 const seats=[]
 for(let k=0;k<8;k++){
  const side=k%2===0?-1:1
  const s=group(studio,-.28+(-1.455+Math.floor(k/2)*.97),-.59+side*1.025,0,side>0?pi:0)
  seats.push(s)
  decal(s,'shadow',0,0,.049,.97,.94,.63)
  cyl(s,metal,0,0,.27,.048,.397)
  for(let a=0;a<5;a++){
   const wheel=group(s,0,0,0,a*2*pi/5)
   rod(wheel,legs,[0,0,.16],[.257,0,.105],.027)
   cyl(wheel,ink,.257,0,.081,.037,.065)
  }
  rounded(s,'#31535b',0,0,.438,.553,.525,.092,.114)
  const rest=rounded(s,'#25454c',0,-.227,.83,.548,.073,.62,.028)
  rest.rotation.x-=.087
  for(const i of [-1,1])box(s,ink,i*.273,.02,.656,.038,.29,.034)
  if(k%3===0){
   const cup=group(s,.27,.54,.793)
   cyl(cup,trim,0,0,.058,.054,.114)
   cyl(cup,'#633920',0,0,.116,.047,.005)
  }else{
   box(s,k%2?'#daebe5':'#efeae0',.126,.485,.803,.225,.21,.014)
  }
 }
 const figures=[]
 for(const [i,s] of seats.entries()){
  const person=group(s)
  const skin=['#c28565','#eeb993','#de9871','#9e5f44'][i%4]
  const suit=['#216e75','#d77e52','#7384aa','#f9e0bf','#d4d7d3','#213e52','#9b654e','#438888'][i]
  const hair=['#36281e','#523727','#151d24'][i%3]
  const body=group(person,0,0,.568)
  orb(body,suit,0,-.025,.226,.205,.149,.327)
  rod(body,skin,[0,.012,.43],[0,.025,.546],.066)
  const head=group(body,0,.028,.631,i%2?.19:-.25)
  orb(head,skin,0,0,0,.116,.126,.148)
  orb(head,hair,0,-.043,.055,.127,.128,.122)
  if(i===1||i===4||i===6)orb(head,hair,0,-.122,.089,.087,.084,.079)
  orb(head,skin,0,.123,-.017,.026,.027,.03)
  for(const side of [-1,1]){
   rod(body,suit,[side*.139,0,.36],[side*.217,.186,.168],.066)
   rod(body,suit,[side*.217,.186,.168],[side*.164,.378,.25],.05)
   orb(body,skin,side*.161,.395,.25,.049,.062,.042)
   rod(person,'#35485e',[side*.081,0,.57],[side*.11,.37,.508],.078)
   rod(person,'#35485e',[side*.11,.37,.508],[side*.11,.36,.148],.067)
   orb(person,ink,side*.11,.402,.107,.071,.129,.045)
  }
  if(i===2||i===5||i===7){
   box(person,'#778993',0,.51,.811,.383,.25,.016)
   const screen=box(person,'#395464',0,.627,.939,.383,.022,.25)
   screen.rotation.x=-.19
  }
  figures.push({person,body,head,suit,hair,skin})
 }
 const walk=group(studio),arms=[],legsWalk=[]
 const head=group(walk,0,0,1.595)
 const jacket=new T.MeshStandardMaterial({color:'#216e75'}),face=new T.MeshStandardMaterial(),hair=new T.MeshStandardMaterial()
 orb(head,face,0,0,0,.121,.126,.152)
 orb(head,hair,0,-.043,.054,.13,.13,.129)
 orb(head,face,0,.123,-.017,.026,.027,.03)
 orb(walk,jacket,0,0,1.175,.21,.151,.34)
 rod(walk,face,[0,0,1.35],[0,0,1.53],.066)
 for(const dir of [-1,1]){
  const arm=group(walk,dir*.198,0,1.34),leg=group(walk,dir*.099,0,.918)
  rod(arm,jacket,[0,0,0],[dir*.04,0,-.31],.065)
  rod(arm,jacket,[dir*.04,0,-.31],[dir*.036,.09,-.567],.057)
  orb(arm,face,dir*.036,.09,-.585,.056,.054,.072)
  rod(leg,'#35485e',[0,0,0],[0,.025,-.417],.086)
  rod(leg,'#35485e',[0,.025,-.417],[0,-.011,-.797],.064)
  orb(leg,ink,0,.043,-.83,.089,.149,.061)
  arms.push(arm);legsWalk.push(leg)
 }
 // Routes run behind the two chair rows. A count transition animates just
 // the person who arrived or is about to leave. No tracking data is inferred.
 const routes=seats.map((seat,i)=>{
  const lane=i%2?1.36:-2.62
  return new T.CatmullRomCurve3([xyz(3.13,-3.25,0),xyz(2.78,-2.84,0),xyz(2.57,lane,0),
   xyz(2.08,lane,0),xyz(seat.position.x,lane,0),xyz(seat.position.x,lane+(i%2?-.21:.21),0)])
 })
 function walkToSeat(i,progress,outward){
  const route=routes[i],f=figures[i]
  const t=outward?1-progress:progress
  const p=route.getPointAt(t),tangent=route.getTangentAt(t)
  walk.visible=true
  jacket.color.set(f.suit);face.color.set(f.skin);hair.color.set(f.hair)
  walk.rotation.y=Math.atan2(-tangent.x,-tangent.z)+(outward?pi:0)
  const rhythm=2*pi*t*route.getLength()/1.14
  walk.position.copy(p);walk.position.y=.023*Math.abs(Math.sin(rhythm))
  for(const j of [0,1]){
   const stride=(j?1:-1)*Math.sin(rhythm)
   arms[j].rotation.x=-.27*stride;legsWalk[j].rotation.x=.38*stride
  }
 }
 // Consolidate the fixed, opaque repeated meshes on the GPU. Moving parts and
 // cutaway partitions keep separate transforms.
 function pack(root){
  root.updateWorldMatrix(true,true)
  const batches=new Map(),inv=root.matrixWorld.clone().invert()
  function visit(q){
   if(q===walk||moving.has(q))return
   if(q!==root&&(shells.some(a=>a.top===q)||figures.some(o=>o.person===q)))return
   if(q.isMesh&&!q.material.transparent){
    const k=[q.geometry.id,q.material.id,q.castShadow].join('.')
    if(!batches.has(k))batches.set(k,[])
    batches.get(k).push(q)
   }
   for(const c of q.children)visit(c)
  }
  visit(root)
  for(const members of batches.values()){
   if(members.length<3)continue
   const a=members[0],batch=new T.InstancedMesh(a.geometry,a.material,members.length)
   batch.castShadow=a.castShadow;batch.receiveShadow=true
   members.forEach((q,i)=>{
    batch.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,q.matrixWorld))
    q.removeFromParent()
   })
   root.add(batch)
  }
 }
 pack(studio)
 const fixtureHeight=room.fixtureHeight??2.77
 const fixtures=room.pts.map((p,i)=>{
  const [x,y]=point(p)
  const housing=group(studio,x,y,fixtureHeight)
  const trim=new T.MeshBasicMaterial({color:'#ffdfa7'})
  const bar=new T.MeshBasicMaterial({color:0xffffff})
  box(housing,trim,0,0,0,1.08,.22,.063,false)
  box(housing,bar,0,0,.035,.963,.177,.025,false)
  box(housing,bar,0,0,-.035,.963,.177,.025,false)
  const wash=decal(studio,'halo',x,y,.065,3.35,3.12,.25)
  const dash=new T.Mesh(new T.PlaneGeometry(1.27,.50),new T.MeshBasicMaterial({
   map:tex('halo'),transparent:true,opacity:.5,depthWrite:false,blending:T.AdditiveBlending}))
  dash.position.set(0,.055,0);dash.rotation.x=-pi/2;housing.add(dash)
  const volume=new T.Mesh(new T.CylinderGeometry(.144,1.04,fixtureHeight-.10,26,1,true),
   new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{weight:{value:0},tone:{value:new T.Color(1,.86,.55)}},
    vertexShader:'varying float v; void main(){v=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying float v; uniform float weight; uniform vec3 tone; void main(){gl_FragColor=vec4(tone,weight*(.18+pow(v,3.)));}'
   }))
  volume.position.copy(xyz(x,y,fixtureHeight/2));studio.add(volume)
  const ring=new T.Mesh(new T.TorusGeometry(.72,.025,6,36),new T.MeshBasicMaterial({color:'#efad45'}))
  ring.position.copy(xyz(x,y,.067));ring.rotation.x=pi/2;studio.add(ring)
  return {housing,bar,trim,dash,wash,volume,ring,i,x,y}
 })
 // One photometric accent for the selected fixture. Other lights use
 // batched pools; the controller output is separate from the display shading.
 const accent=new T.SpotLight(0xffdf99,0,4.4,.54,.66,1.55)
 scene.add(accent,accent.target)
 const paths=[]
 const airMat=new T.MeshBasicMaterial({color:'#2396ab',transparent:true,opacity:.27,depthWrite:false})
 for(let i=0;i<5;i++){
  const curve=new T.CubicBezierCurve3(xyz(-2+i*.315,2.25,2.38),xyz(-2+i*.342,1.54,2.41),
   xyz(-2.25+i*.65,.4,2.25),xyz(-2.32+i*.8,-.95,1.36))
  const wire=new T.Mesh(new T.TubeGeometry(curve,21,.012,5,false),airMat);studio.add(wire)
  const pips=[0,1,2].map(()=>orb(studio,new T.MeshBasicMaterial({color:'#31c4cb'}),0,0,0,.045,.057,.045,false))
  paths.push({wire,curve,pips})
 }
 const night=new T.Color(0xaac8fa)
 const skyLight=new T.HemisphereLight(0xfffaff,0xdbe7f2,1.46)
 const sun=new T.DirectionalLight(0xffe2b4,2.3)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:1,far:42})
 sun.shadow.mapSize.set(1024,1024)
 sun.shadow.bias=-.00034;sun.shadow.normalBias=.018
 const soft=new T.DirectionalLight(0xf3f8ff,1)
 soft.position.set(4,5,4)
 scene.add(skyLight,sun,sun.target,soft)
 const ground=new T.ShadowMaterial({opacity:.16,color:'#0e2e3f'})
 const plane=mesh(studio,flat,ground,0,0,-.239,70,1,70,false)
 plane.rotation.x=-pi/2
 // Independent contact wash keeps the model grounded in diffuse weather.
 decal(studio,'shadow',0,.24,-.241,14.6,13.9,.49)
 const pads=fixtures.map(f=>at(room.pts[f.i],fixtureHeight+.05))
 let width,height,last
 // Use one camera and two horizontal scissor rectangles. Both passes
 // use the same light geometry and movement phase, with no second GL context.
 const gl=renderer.getContext()
 let fence=null
 function ready(){
  if(!fence)return true
  if(gl.isContextLost()){fence=null;return false}
  if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED)return false
  gl.deleteSync(fence)
  fence=null
  return true
 }
 function draw(v,frame,selected,layer,phase,motion,compare){
  const points=paint(v,frame,selected,layer,phase,motion,compare)
  // A manual seek always paints. Decorative movement can wait for the GPU.
  if(!frame.lightsOnly&&!gl.isContextLost()){
   if(fence)gl.deleteSync(fence)
   fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0)
  }
  return points
 }
 function paint(v,frame,selected,layer,phase,motion,compare){
  if(!compare)return pass(v,frame,selected,layer,phase,motion)
  const split=Math.round(v.w*compare.cut)
  renderer.setScissorTest(true)
  try{
   renderer.setScissor(0,0,split,v.h)
   const points=pass(v,compare.fixed,selected,layer,phase,motion)
   renderer.setScissor(split,0,v.w-split,v.h)
   pass(v,compare.smart,selected,layer,phase,motion)
   return points
  }finally{
   renderer.setScissorTest(false)
   renderer.setScissor(0,0,v.w,v.h)
  }
 }
 function pass(v,frame,selected,layer,phase,motion){
  if(!v.w||!v.h)return
  if(width!==v.w||height!==v.h){
   width=v.w;height=v.h
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1))
   renderer.setSize(width,height,false)
  }
  const forward=xyz(...v.forward),up=xyz(...v.up)
  const center=xyz(...v.target)
  camera.position.copy(center).addScaledVector(forward,-v.distance)
  camera.up.copy(up);camera.lookAt(center)
  camera.aspect=width/height
  camera.fov=2*Math.atan(height/(2*v.lens))/rad
  camera.updateProjectionMatrix()
  const {sky,count,ach}=frame
  const az=sky.az*rad,alt=sky.altitude*rad
  sun.position.copy(xyz(20*Math.sin(az)*Math.cos(alt),20*Math.cos(az)*Math.cos(alt),20*Math.sin(alt)))
  const transmittance=frame.blind??1
  const roller=frame.roller??transmittance
  shade.visible=hem.visible=roller<.98
  shade.scale.y=1.85*(1-roller)
  shade.position.y=2.6-shade.scale.y*.5
  hem.position.y=2.6-shade.scale.y
  for(const slat of pleats)slat.visible=shade.visible&&slat.position.y>hem.position.y+.025
  const clear=frame.manualBearing?0:1-sky.cover/100
  const daylight=sky.light*(.36+.64*clear)*transmittance
  // A cutaway wall must not admit direct light from behind the glazing.
  const facesSun=Math.cos(az-275*rad)>0
  sun.intensity=facesSun?clear*transmittance*clamp(sky.light*5,0,1)*1.72:0
  const lamp=frame.power.lights/(room.fixtures*30)
  const dusk=frame.fullDay?clamp((5-sky.altitude)/12,0,1):0
  skyLight.color.set('#fffaff').lerp(night,dusk)
  skyLight.intensity=.88-.54*dusk+.78*daylight+lamp*1.21
  soft.intensity=.42-.29*dusk+lamp*.49+daylight*.48
  soft.color.setRGB(1,.95-lamp*.097,.9-lamp*.177)
  for(const {top,normal:[a,b]} of shells){
   top.visible=v.pitch>73||forward.x*a-forward.z*b>-.09
  }
  board(frame)
  screen.color.setScalar(count===0&&!frame.lightsOnly?.32:1)
  const tint=frame.temp<3500?'#ffb461':frame.temp>4200?'#d6ecff':'#ffdf99'
  accent.color.set(tint)
  if(frame.lightsOnly)soft.color.lerp(accent.color,.5)
  walk.visible=false
  if(motion)walkToSeat(motion.i,motion.t,motion.outward)
  const visible=count??0
  for(const [i,f] of figures.entries()){
   f.person.visible=i<visible&&i!==motion?.i
   if(!f.person.visible)continue
   f.head.rotation.y=(i%2===0?-.37:.28)+.105*Math.sin(phase*1.22+i*.72)
   f.body.rotation.x=-.076+.038*Math.sin(phase*1.1+i*1.34)
   f.body.rotation.y=Math.sin(phase*.56+i*.78)*.074
  }
  for(const f of fixtures){
   const pct=frame.points[f.i].output/100,focus=f.i===selected
   if(focus){
    accent.intensity=layer==='light'?pct*14:0
    accent.position.copy(xyz(f.x,f.y,fixtureHeight-.07))
    accent.target.position.copy(xyz(f.x,f.y,0))
   }
   f.trim.color.setHex(focus?0xe8831f:pct?0x6c6453:0x536772)
   f.bar.color.setRGB(.25+1.36*pct,.30+1.09*pct,.34+.61*pct)
   if(frame.lightsOnly){
    f.bar.color.set('#526068').lerp(accent.color,pct)
    f.wash.material.color.copy(accent.color)
    f.volume.material.uniforms.tone.value.copy(accent.color)
   }
   f.dash.material.opacity=pct*.74
   f.housing.visible=layer==='light'||layer==='all'&&v.pitch>65
   f.volume.visible=pct>0&&layer==='light'
   f.volume.material.uniforms.weight.value=pct*(focus?.78:.24)
   f.ring.visible=focus&&layer==='light'
   f.ring.scale.setScalar(1+.045*Math.sin(phase*2))
   f.wash.material.opacity=pct*(focus?.69:.43)
  }
  for(const [i,path] of paths.entries()){
   const on=(layer==='air'||layer==='all'&&ach>=6)&&i<Math.ceil(ach/1.3)
   path.wire.visible=on
   for(const [k,p] of path.pips.entries()){
    p.visible=on
    if(on)p.position.copy(path.curve.getPoint((phase*(.14+ach*.051)+k/3+i*.074)%1))
   }
  }
  // Moving occupants and the sun cast into the same depth buffer as the room.
  const key=[count,sky.az.toFixed(1),v.yaw.toFixed(0),v.pitch.toFixed(0),sky.cover,roller,transmittance,frame.manualBearing].join('/')
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=last!==key||!!motion
  last=motion?null:key
  renderer.render(scene,camera)
  return pads.map(p=>{
   const q=p.clone().project(camera)
   const floor=p.clone();floor.y=.05;floor.project(camera)
   return [(q.x+1)*width/2,(1-q.y)*height/2,(floor.x+1)*width/2,(1-floor.y)*height/2]
  })
 }
 function dispose(){
  const materials=new Set(),geometries=new Set()
  scene.traverse(obj=>{
   if(obj.isInstancedMesh)obj.dispose()
   if(obj.isMesh){materials.add(obj.material);geometries.add(obj.geometry)}
  })
  for(const x of [...materials,...geometries,...textures.values()])x.dispose()
  if(fence)gl.deleteSync(fence)
  sun.shadow.dispose();renderer.dispose()
 }
 return {draw,dispose,ready}
}
