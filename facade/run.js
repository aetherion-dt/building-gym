import {extra,world} from './world.js'
import * as T from 'three'
const models=JSON.parse(document.getElementById("models").textContent), $=s=>document.querySelector(s),D=Math.PI/180
const sites=[['탐페레','핀란드',61.5,6],['몬차','이탈리아',45.58,9],['호주프','폴란드',50.3,5]]
const keys=['tampere','monza','chorzow']
for(const item of extra){
 const n=keys.length;keys.push(item.key)
 sites.push([item.city,item.country,item.parts[0].outline[0][1]])
 $('#city').add(new Option(item.city,String(n)))
}
const cv=$('#building'),ctx=cv.getContext('webgl2',{antialias:true,alpha:true})
let renderer,scene,camera,root,sun,mesh,edges,viewHeight,range,az,tilt=.36,zoom=1,idx=0,windows,base,level=-1,sunZ,cloud,altitude,head,tot,light,colors=[],dirty=false
let fallback
if(ctx){
 renderer=new T.WebGLRenderer({canvas:cv,context:ctx,alpha:true,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 scene=new T.Scene();camera=new T.OrthographicCamera(-50,50,50,-50,.1,1000)
 scene.add(new T.HemisphereLight(0xffffff,0xb6cbd3,1.77))
 sun=new T.DirectionalLight(0xffeed4,1.65);scene.add(sun)
 const fill=new T.DirectionalLight(0xd4efff,.86);fill.position.set(-1,1,-1);scene.add(fill)
}else fallback=cv.getContext('2d')
function load(n){
 $('#city').value=String(n);idx=n;az=[.48,1.03,.7,.56,.7,1.35][n]??.62;tilt=.34;zoom=1;level=-1
 let m=models[idx]??(models[idx]=world(extra[n-3]));windows=m.boxes.filter(b=>b[0]===1)
 base=m.levels.map(a=>a[0])
 let maxZ=Math.max(...windows.map(b=>b[3]+b[6]*.5)),minZ=base[0]
 let corners=windows.flatMap(b=>[[b[1]-b[4]/2,b[2]-b[4]/2],[b[1]+b[4]/2,b[2]+b[4]/2]])
 range=Math.max(...corners.map(([x,y])=>Math.hypot(x,y)))+1
 viewHeight=(maxZ+minZ)*.5
 $('#floor').innerHTML='<option value="-1">전체 층</option>'+base.map((h,i)=>windows.some(w=>floor(w)===i)?'<option value="'+i+'">'+(idx===1?i===0?'지하 1층':i+'층':(i+1)+'층')+'</option>':'').join('')
 $('#info').textContent=sites[n][1]+'  ·  IFC 창호 '+windows.length+'개'
 $('.badge').textContent=m.site?'실제 윤곽 · 가상 창':'실제 BIM · 모의 조명'
 if(m.site)$('#info').textContent=m.site.country+' · '+m.site.label
 $('#osm').hidden=!m.site
 $('#source').textContent=m.site?m.site.parts.map(p=>p.name+' · '+p.height+' m').join(' / '):''
 if(ctx){
 if(root){scene.remove(root);root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})}
 root=new T.Group();scene.add(root)
 m.meshes.forEach(([v,f],i)=>{
  if(!f.length)return
  let g=new T.BufferGeometry();let pos=new Float32Array(v.length)
  for(let j=0;j<v.length;j+=3){pos[j]=v[j]/100;pos[j+1]=v[j+2]/100-viewHeight;pos[j+2]=-v[j+1]/100}
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(f);g=g.toNonIndexed();g.computeVertexNormals()
  root.add(new T.Mesh(g,new T.MeshStandardMaterial({color:[0xe1e9e9,0x9daeb8,0x688092,0x728b94][i],roughness:.85,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:1,polygonOffsetFactor:1})))
  root.add(new T.LineSegments(new T.EdgesGeometry(g,35),new T.LineBasicMaterial({color:0x335460,transparent:true,opacity:.32})))
 })
 mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),windows.length)
 const ob=new T.Object3D()
 windows.forEach((b,i)=>{ob.position.set(b[1],b[3]-viewHeight,-b[2]);ob.rotation.y=b[7];ob.scale.set(b[4],b[6],Math.max(.16,b[5]+.09));ob.updateMatrix();mesh.setMatrixAt(i,ob.matrix)})
 root.add(mesh)
 }
 update()
}
function floor(b){let i=base.length-1;while(i>0&&b[3]<base[i])i--;return i}
function update(){
 const hour=+$('#hour').value,lat=sites[idx][2]*D,de=+$('#season').value*D,H=(hour-12)*15*D
 cloud=+$('#weather').value
 let east=-Math.cos(de)*Math.sin(H),north=Math.cos(lat)*Math.sin(de)-Math.sin(lat)*Math.cos(de)*Math.cos(H)
 sunZ=Math.sin(lat)*Math.sin(de)+Math.cos(lat)*Math.cos(de)*Math.cos(H)
 altitude=Math.asin(sunZ)/D;let sky=Math.max(0,sunZ);tot=0;light=0;let count=0
 let use=+$('#presence').value
 colors=windows.map((b,i)=>{
  let nx=-Math.sin(b[7]),ny=Math.cos(b[7]);if(idx>=3||b[1]*nx+b[2]*ny<0){nx=-nx;ny=-ny}
  let beam=Math.max(0,nx*east+ny*north)
  let ratio=Math.min(1,cloud*Math.min(1,sky*5)*(.26*sky+.85*beam))
  let output=use?Math.max(.1,1-ratio):.1
  let active=level<0||floor(b)===level
  if(active){tot+=output;count++;light+=ratio}
  const col=active?new T.Color(0x235870).lerp(new T.Color(0xffb23d),output**1.6):new T.Color(0x91a7b4)
  if(ctx)mesh.setColorAt(i,col);return '#'+col.getHexString()
 })
 if(ctx){mesh.instanceColor.needsUpdate=true;sun.position.set(east,Math.max(.1,sunZ),-north);sun.intensity=.4+sky*cloud*2.1}
 $('#at').textContent=String(hour).padStart(2,'0')+':00'
 $('#power').textContent=Math.round(tot/count*100)+'%'
 $('#lux').textContent=Math.round(light/count*100)+'%'
 $('#sun').textContent=altitude<=0?'일몰 후':Math.round(altitude)+'°'
 $('#howmany').textContent=count+(idx>=3?'개 모의 구역':'개 창호 기준')
 $('#scene').style.setProperty('--glow',sky===0?'#a7bdcd':cloud<.6?'#dbe3e7':'#cee6ee')
 paint()
}
function paint(){if(dirty)return;dirty=true;requestAnimationFrame(()=>{dirty=false
 let w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return
 let r=w/h,fr=Math.max(range*1.09/r,range*Math.sin(tilt)+viewHeight+6)/zoom
 if(ctx){
 if(cv.width!==Math.floor(w*renderer.getPixelRatio())||cv.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false)
 Object.assign(camera,{left:-fr*r,right:fr*r,top:fr,bottom:-fr})
 camera.position.set(400*Math.sin(az)*Math.cos(tilt),400*Math.sin(tilt),400*Math.cos(az)*Math.cos(tilt));camera.lookAt(0,0,0);camera.updateProjectionMatrix();renderer.render(scene,camera)
 }else{
 const c=fallback,m=models[idx];cv.width=w*2;cv.height=h*2;c.scale(2,2)
 let size=h/(2*fr),draw=[],i=0
 for(let b of m.boxes){
  let [t,x,y,z,l,d,H,a]=b;let col=t===1?colors[i++]:['#dee7ea','','#9bacb2','#839aa9','#748492'][t]
  let points=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,v])=>[x+u*l/2*Math.cos(a)-v*d/2*Math.sin(a),y+u*l/2*Math.sin(a)+v*d/2*Math.cos(a)])
  let q=points.map(([X,Y])=>[X*Math.cos(az)+Y*Math.sin(az),X*Math.sin(az)-Y*Math.cos(az)])
  function project([a,b],e){return [w/2+a*size,h/2+size*(b*Math.sin(tilt)-(z-viewHeight+e)*Math.cos(tilt))]}
  for(let j=0;j<4;j++){let A=q[j],B=q[(j+1)%4];if(A[0]>B[0])continue;draw.push([(A[1]+B[1])/2+(t===1?.4:0),[project(A,H/2),project(B,H/2),project(B,-H/2),project(A,-H/2)],col])}
  if(t!==1)draw.push([Math.max(...q.map(a=>a[1])),q.map(a=>project(a,H/2)),'#f2f7fa'])
 }
 for(let [,path,color] of draw.sort((a,b)=>a[0]-b[0])){c.beginPath();for(let a of path)c.lineTo(...a);c.closePath();c.fillStyle=color;c.fill();c.lineWidth=.5;c.strokeStyle='#65808c';c.stroke()}
 }
})}
let drag
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,az,tilt];cv.setPointerCapture(e.pointerId)}
cv.onpointermove=e=>{if(!drag)return;az=drag[2]-(e.clientX-drag[0])*.009;tilt=Math.max(.04,Math.min(1.25,drag[3]+(e.clientY-drag[1])*.006));paint()}
cv.onlostpointercapture=()=>drag=null
cv.onpointerup=cv.onpointercancel=()=>drag=null
$('#rotate').onclick=()=>{az+=Math.PI/4;paint()}
$('#zoom').onclick=()=>{zoom=zoom===1?1.45:1;$('#zoom').textContent=zoom===1?'확대':'원래 크기';paint()}
$('#floor').onchange=e=>{level=+e.target.value;update()}
for(let id of ['hour','weather','season','presence'])$('#'+id).oninput=update
$('#city').onchange=e=>{load(+e.target.value);{const here=new URL(location.href);here.searchParams.set('site',keys[idx]);history.replaceState(null,'',here)}if(parent!==window)parent.postMessage({site:keys[idx]},location.origin);$('#zoom').textContent='확대'}
new ResizeObserver(paint).observe(cv)
load(Math.max(0,keys.indexOf(new URLSearchParams(location.search).get('site'))))
