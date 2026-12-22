'use strict'

// A projected point contains CSS pixels x, y and signed camera depth.
// Rasterize only the table's bounding rectangle. Overlapping surfaces compete
// per sample, so crossing a table's center cannot reorder an entire person.
function drawMeetingTable(ctx,project,seats,people,detail){
 const n=Math.ceil(seats/2),length=.74*n
 const corners=[]
 for(const x of [-length/2-.25,length/2+.25])
  for(const y of [-1.3,1.3])
   for(const z of [0,1.62])corners.push(project(x,y,z))
 const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1])
 const x0=Math.max(0,Math.floor(Math.min(...xs)-1))
 const y0=Math.max(0,Math.floor(Math.min(...ys)-1))
 const ratio=ctx.getTransform().a
 const w=Math.min(ctx.canvas.width/ratio,Math.ceil(Math.max(...xs)+1))-x0
 const h=Math.min(ctx.canvas.height/ratio,Math.ceil(Math.max(...ys)+1))-y0
 if(w<=0||h<=0)return
 const d=detail?Math.max(1.5,ratio):3
 const W=Math.ceil(w*d),H=Math.ceil(h*d)
 const tile=document.createElement('canvas')
 tile.width=W;tile.height=H
 const painter=tile.getContext('2d'),image=painter.createImageData(W,H)
 const depth=new Float32Array(W*H).fill(-Infinity)
 function vertex(x,y,z){
  const [u,v,t]=project(x,y,z)
  return [(u-x0)*d,(v-y0)*d,t]
 }
 function triangle(a,b,c,color,shade){
  const x1=b[0]-a[0],y1=b[1]-a[1],x2=c[0]-a[0],y2=c[1]-a[1]
  const area=x1*y2-x2*y1
  if(Math.abs(area)<1e-6)return
  const xMin=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])))
  const xMax=Math.min(W,Math.ceil(Math.max(a[0],b[0],c[0])))
  const yMin=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])))
  const yMax=Math.min(H,Math.ceil(Math.max(a[1],b[1],c[1])))
  const r=(color>>16)*shade,g=(color>>8&255)*shade,blue=(color&255)*shade
  for(let y=yMin;y<yMax;y++)for(let x=xMin;x<xMax;x++){
   const dx=x+.5-a[0],dy=y+.5-a[1]
   const u=(dx*y2-dy*x2)/area,v=(dy*x1-dx*y1)/area
   if(u<-.00001||v<-.00001||u+v>1.00001)continue
   const index=x+y*W,t=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2])
   if(t<=depth[index])continue
   depth[index]=t
   const i=index*4
   image.data[i]=r;image.data[i+1]=g;image.data[i+2]=blue;image.data[i+3]=255
  }
 }
 function quad(a,b,c,d,color,shade=1){
  triangle(a,b,c,color,shade)
  triangle(a,c,d,color,shade)
 }
 function prism(x,y,z,width,span,height,color){
  const loop=t=>[vertex(x-width/2,y-span/2,t),vertex(x+width/2,y-span/2,t),
   vertex(x+width/2,y+span/2,t),vertex(x-width/2,y+span/2,t)]
  const a=loop(z),b=loop(z+height)
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad(a[i],a[j],b[j],b[i],color,[.69,.81,.73,.86][i])
  }
  quad(...b,color)
 }
 function oval(x,y,z,rx,ry,rz,color){
  const count=detail?10:6
  let prev
  for(const t of [-1,-.56,.25,.72,1]){
   const size=Math.sqrt(1-t*t)
   const ring=Array.from({length:count},(_,i)=>{
    const a=i*Math.PI*2/count
    return vertex(x+Math.cos(a)*rx*size,y+Math.sin(a)*ry*size,z+rz*t)
   })
   if(prev)for(let i=0;i<count;i++){
    const j=(i+1)%count
    quad(prev[i],prev[j],ring[j],ring[i],color,.78+t*.22)
   }
   prev=ring
  }
 }
 for(const x of [-1,1])for(const y of [-1,1])
  prism(x*(length/2-.18),y*.36,0,.08,.08,.65,0x506477)
 prism(0,0,.63,length,1.02,.105,0xf1d5a8)
 prism(0,0,.736,length*.72,.064,.01,0xae8c70)
 if(detail)for(const x of [-.32,.32])prism(length*x,.2,.743,.33,.24,.03,0x44667a)
 for(let i=0;i<seats;i++){
  const side=i%2?1:-1,x=(Math.floor(i/2)-(n-1)/2)*.74,y=side*.85
  if(detail)prism(x,y,0,.095,.095,.34,0x3c5669)
  prism(x,y,.32,.47,.46,.13,0x546a7f)
  prism(x,y+.22*side,.4,.46,.08,.44,0x859db0)
  if(i>=people)continue
  const shirt=[0x215682,0xf6fafb,0x255d62][i%3]
  prism(x,y-.17*side,.456,.34,.45,.115,0x314454)
  oval(x,y,.84,.223,.16,.40,shirt)
  for(const j of [-1,1]){
   prism(x+j*.19,y-.14*side,.79,.103,.37,.115,shirt)
   if(detail)oval(x+j*.19,y-.36*side,.84,.061,.093,.064,0xe1ae80)
  }
  oval(x,y-.044*side,1.286,.133,.14,.174,0xf0c299)
  oval(x,y-.002*side,1.348,.14,.14,.123,i%3?0x493932:0x302e36)
 }
 painter.putImageData(image,0,0)
 ctx.drawImage(tile,x0,y0,W/d,H/d)
}
