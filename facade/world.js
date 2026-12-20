import {Vector2, ShapeUtils} from 'three'
import footprints from '../lighting/footprints.json'

// Source rings are lon/lat. Work in local metres, east and north.
export function world(site) {
 const pts=site.parts.flatMap(p=>p.outline)
 const middle=a=>(Math.min(...a)+Math.max(...a))/2
 const lon=middle(pts.map(p=>p[0])),lat=middle(pts.map(p=>p[1]))
 const units=111320,scale=units*Math.cos(lat*Math.PI/180)
 let boxes=[],meshes=[[[],[]],[[],[]]],levels=[]
 for(const part of site.parts){
  const {base,height}=part
  const ring=part.outline.map(([x,y])=>new Vector2((x-lon)*scale,(y-lat)*units))
  if(ShapeUtils.isClockWise(ring))ring.reverse()
  const [v,f]=meshes[base?1:0],offset=v.length/3,N=ring.length
  for(const z of [base,height])for(const p of ring)v.push(p.x*100,p.y*100,z*100)
  for(const [a,b,c] of ShapeUtils.triangulateShape(ring,[])){
   f.push(offset+a+N,offset+b+N,offset+c+N,offset+c,offset+b,offset+a)
  }
  const step=height/part.levels
  if(!base&&!levels.length)levels=Array.from({length:part.levels},(_,i)=>[i*step])
  for(let i=0;i<N;i++){
   const j=(i+1)%N,A=ring[i],B=ring[j],a=offset+i,b=offset+j
   f.push(a,b,b+N,a,b+N,a+N)
   const length=A.distanceTo(B),angle=Math.atan2(B.y-A.y,B.x-A.x)
   boxes.push([0,(A.x+B.x)/2,(A.y+B.y)/2,(base+height)/2,length,.12,height-base,angle])
   if(base||length<2)continue
   // Synthetic perimeter zones. No inference of actual room or light locations.
   const count=Math.max(1,Math.round(length/5))
   for(let k=0;k<count;k++) {
    const u=(k+.5)/count,x=A.x+(B.x-A.x)*u+.13*Math.sin(angle),y=A.y+(B.y-A.y)*u-.13*Math.cos(angle)
    for(let l=0;l<part.levels;l++)boxes.push([1,x,y,(l+.52)*step,.82*length/count,.12,.63*step,angle])
   }
  }
 }
 return {boxes,levels,meshes,site,lat}
}
export const extra=footprints.sites
