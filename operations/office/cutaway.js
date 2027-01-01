'use strict'

// The cutaway retains wall lengths, window spans and the sensor side. Furniture,
// lamp geometry and the soft light pools are symbols, not a light transport model.
function officeMesh(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true})
 if(!gl)return null
 const vert=`#version 300 es
 precision highp float;
 layout(location=0)in vec3 p;
 layout(location=1)in vec3 normal;
 layout(location=2)in vec3 tint;
 layout(location=3)in float kind;
 layout(location=4)in float group;
 uniform vec3 target,right,up,forward;
 uniform float distanceToTarget;
 uniform vec2 zoom;
 out vec3 n,c,world;
 flat out int k,wall;
 void main(){
   vec3 local=p-target;
   float z=distanceToTarget+dot(local,forward);
   gl_Position=vec4(zoom*vec2(dot(local,right),dot(local,up)),z*1.002-.16,z);
   n=normal;c=tint;world=p;k=int(kind);wall=int(group);
 }`
 const frag=`#version 300 es
 precision highp float;
 in vec3 n,c,world;
 flat in int k,wall;
 uniform vec3 eye,forward;
 uniform vec2 halfSpan,desk;
 uniform vec4 windows;
 uniform float lamp,west,dark,high;
 out vec4 color;
 float field(vec2 p,vec2 h,float r){
   vec2 a=max(vec2(0.),abs(p)-h);
   return exp(-dot(a,a)/(r*r));
 }
 float line(float x){return 1.-smoothstep(.02,.02+fwidth(x)*.85,abs(fract(x)-.5));}
 float glass(float y,float p,float w){return (1.-smoothstep(.0,.47,abs(y-p)-w)) * step(.1,w);}
 void main(){
   vec3 p=world;
   bool cut=(wall==1&&forward.x>0.)||(wall==2&&forward.y<0.)||
     (wall==3&&forward.x<0.)||(wall==4&&forward.y>0.);
   if(cut&&p.z>.18)discard;
   if(high>.5&&wall==5)discard;
   vec3 N=normalize(n);
   vec3 V=normalize(eye-p);
   float rim=pow(1.-max(0.,dot(V,N)),3.);
   vec3 L=normalize(vec3(-.7,-.48,1.35));
   float d=.67+.28*max(0.,dot(N,L))+.10*N.z+.10*max(0.,dot(N,normalize(vec3(.64,1.,.5))));
   vec3 base=c*d*(1.-.19*dark)+.029*rim;
   float edge=max(0.,min(halfSpan.x-abs(p.x),halfSpan.y-abs(p.y)));
   float side=p.x+halfSpan.x;
   float pad=glass(p.y-.16*side,windows.x,windows.y)+glass(p.y-.16*side,windows.z,windows.w);
   float sideLight=pad*exp(-.4*max(0.,side-.4))*west;
   float pool=field(p.xy,vec2(desk.x*.76,desk.y*.70),1.32);
   if(k==1){
      float grid=max(line(p.x*1.85),line(p.y*1.85));
      float shadow=.25*field(p.xy,desk+.06,.34)+.11*field(p.xy,desk+.63,.53);
      float deskAO=field(p.xy-vec2(.1,-.03),desk+vec2(.69,.46),.48);
      base=(base*(1.-.043*grid-.16*deskAO)-vec3(.058,.037,.018)*deskAO)
        *(1.-.26*exp(-edge*6.)-shadow);
   }
   if(k==2){
      float grain=.015*sin(73.*p.y+398.*p.x+3.1*sin(16.*p.y))+.009*sin(287.*p.x);
      base+=vec3(grain);
      base*=1.-.14*exp(-edge*9.);
   }
   if(k==3){
      float u=clamp(.22+p.z/3.2+.09*sin(8.*p.z),.0,1.);
      vec3 pane=mix(vec3(.58,.75,.83),vec3(.92,.98,1.),u);
      base=pane*(1.-.19*dark);
      if(wall==1)base+=vec3(.11,.047,.015)*west;
   }else if(k==4){
      base=mix(vec3(.41,.54,.61),vec3(1.,.81,.27),lamp);
   }else if(k==5){
      base=vec3(.04,.71,.64);
   }else{
      base*=.87+.13*smoothstep(0.,.15,p.z);
      base+=vec3(.27,.19,.04)*lamp*pool+vec3(.27,.24,.14)*sideLight;
      if(k==1)base+=.04*lamp*pool;
   }
   color=vec4(base,1.);
 }`
 const {box,upload,at,project,draw}=fixtureMesh(gl,vert,frag)
 const ivory=[233,235,236], pale=[184,201,212],stone=[162,184,197],steel=[80,103,121],trim=[33,57,78],pine=[209,175,127]
 let last,desk
 function build(room){
  const {w,d,north,west,door,panel}=room
  const x=w/2,y=d/2
  const shape=(x,y,z,w,d,h,tint,k=0,r=0,group=0)=>box(x,y,z,w,d,h,tint,k,group,r)
  shape(0,0,-.22,w+.27,d+.27,.15,steel,0,.1)
  shape(0,0,-.107,w+.26,d+.26,.16,pale,0,.085)
  shape(0,0,-.02,w+.04,d+.04,.04,[197,208,215],1)
  // North and west walls use the openings in the study. Front walls retract
  // as the camera crosses their exterior, leaving the floor outline visible.
  for(const [id,len,windows] of [[1,d,west],[2,w,north],[3,d,[]],[4,w,[]]]){
   const side=id%2===1
   function wall(start,width,z,height,thickness,tint,k=0,inset=0){
     const a=start+width/2-len/2
     if(width<=0)return
     if(side)shape((id===1?-1:1)*(x+.06-inset),-a,z,thickness,width,height,tint,k,0,id)
     else shape(a,(id===2?1:-1)*(y+.06-inset),z,width,thickness,height,tint,k,0,id)
   }
   function segment(start,width){
     wall(start,width,1.40,2.80,.136,ivory)
     wall(start,width,.052,.104,.156,stone)
     wall(start,width,2.823,.046,.158,pale)
     for(let m=1;m<width/.86;m++)wall(start+m*.86,.009,1.42,2.61,.141,[213,223,229])
   }
   let at=0
   for(const [start,width]of windows){
     segment(at,start-at)
     wall(start,width,.215,.43,.14,pale)
     wall(start,width,.433,.044,.235,ivory)
     wall(start,width,1.616,2.34,.039,stone,3)
     wall(start,width,2.80,.089,.131,steel)
     for(const a of [start,start+width-.046])wall(a,.046,1.615,2.37,.093,steel)
     if(width>.7)wall(start+.557,.045,1.615,2.37,.083,steel)
     for(const z of [.72,1.91])wall(start,.58,z,.039,.08,steel)
     wall(start+.06,width-.12,.238,.31,.075,ivory,0,.185)
     for(let l=.095;l<width-.095;l+=.062)wall(start+l,.009,.238,.28,.083,pale,0,.187)
     at=start+width
   }
   if((id===3&&door[0]==='e')||(id===4&&door[0]==='s')){
     const a=door[1]
     segment(at,a-at)
     wall(a,1.07,2.48,.69,.138,steel)
     wall(a,1.07,1.075,2.15,.088,pine)
     wall(a+.16,.18,1.04,.035,.18,trim)
     wall(panel-.114,.23,1.6,.24,.124,trim,0,.08)
     wall(panel-.091,.18,1.6,.193,.03,stone,5,.15)
     at=a+1.07
   }
   segment(at,len-at)
  }
  const along=d>4.7
  const length=d>6?3.55:2.34
  desk=along?[.62,length/2]:[length/2,.62]
  // Shared table with two facing rows, chairs, monitor arms and materials.
  const rect=(a,b,z,l,m,h,t,k=0,r=0,g=0)=>along?shape(b,a,z,m,l,h,t,k,r,g):shape(a,b,z,l,m,h,t,k,r,g)
  rect(0,0,.72,length,1.24,.09,pine,2,.057)
  rect(0,0,.656,length-.08,1.15,.048,steel,0,.06)
  rect(0,0,.767,length-.24,.095,.018,steel,0,.016)
  for(const u of [-1,1])for(const v of [-1,1]){
    rect(u*(length/2-.115),v*.508,.34,.068,.068,.68,steel)
  }
  const seats=d>6?3:2
  for(let i=0;i<seats;i++){
   const a=(i-(seats-1)/2)*length/seats
   for(const b of [-1,1]){
     rect(a,b*.94,.055,.43,.078,.045,steel,0,.025)
     rect(a,b*.94,.055,.078,.39,.047,steel,0,.025)
     rect(a,b*.94,.222,.073,.073,.389,steel)
     rect(a,b*.94,.45,.46,.448,.098,[57,113,131],0,.072)
     rect(a,b*1.127,.693,.475,.08,.45,[56,106,125],0,.04)
     rect(a,b*.159,.795,.21,.12,.028,steel)
     rect(a,b*.159,.91,.05,.04,.253,steel)
     rect(a,b*.154,1.151,.52,.035,.31,trim,0,.013)
     rect(a,b*.176,1.157,.488,.014,.273,[77,110,130])
     rect(a,b*.46,.788,.33,.12,.015,pale,0,.012)
   }
  }
  // Fixture color reads the dimming setpoint only.
  for(const i of [-1,1]){
    rect(0,i*.857,2.36,length-.29,.14,.105,steel,0,.027,5)
    rect(0,i*.857,2.294,length-.29,.14,.048,ivory,4,.023,5)
    rect(0,i*.857,2.418,length-.37,.08,.015,ivory,4,0,5)
    for(const s of [-1,1])rect((length/2-.31)*s,i*.857,2.606,.014,.014,.39,steel,0,0,5)
  }
  upload()
 }
 return (v,room,lamp,west,dark)=>{
   if(room!==last){ build(room);last=room }
   project(canvas,v)
   gl.uniform2f(at('desk'),...desk)
   gl.uniform2f(at('halfSpan'),room.w/2,room.d/2)
   const panes=[0,0,0,0]
   room.west.forEach(([s,w],i)=>{panes[2*i]=room.d/2-s-w/2;panes[2*i+1]=w/2})
   gl.uniform4fv(at('windows'),panes)
   gl.uniform1f(at('lamp'),lamp)
   gl.uniform1f(at('west'),west)
   gl.uniform1f(at('high'),v.pitch>70?1:0)
   gl.uniform1f(at('dark'),dark?1:0)
   draw()
 }
}
