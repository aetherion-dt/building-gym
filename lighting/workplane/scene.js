'use strict'

// A movable work surface in metres. Only the colored 1.6 × 0.8 m rectangle
// represents sampled positions. The hardware is drawn to explain the section.
function deskRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {antialias:true, alpha:true, premultipliedAlpha:false})
  if (!gl) return null
  const vert = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 p;
  layout(location=1) in vec3 n;
  layout(location=2) in vec3 tint;
  layout(location=3) in float material;
  layout(location=4) in float slide;
  uniform vec3 target, right, up, forward;
  uniform vec2 zoom;
  uniform float distanceToTarget, height;
  out vec3 pos, normal, pigment;
  flat out int kind;
  void main() {
    pos = p + vec3(0.,0.,slide * (height - .8));
    vec3 local = pos - target;
    float d = distanceToTarget + dot(local,forward);
    gl_Position = vec4(zoom * vec2(dot(local,right),dot(local,up)),d*1.0015-.08,d);
    normal=n; pigment=tint; kind=int(material);
  }`
  const frag = `#version 300 es
  precision highp float;
  in vec3 pos, normal, pigment;
  flat in int kind;
  uniform float height, dark, top, lightType;
  uniform float levels[45];
  uniform vec3 palette[7];
  uniform vec3 eye;
  out vec4 color;
  float sq(float x){return x*x;}
  float ambient(vec2 p, vec2 edge, float r) {
    vec2 q=max(abs(p)-edge,0.);
    return exp(-dot(q,q)/(r*r));
  }
  float lux(vec2 point) {
    vec2 uv=clamp(point * vec2(5.,-5.)+vec2(4.,2.),vec2(0.),vec2(8.,4.));
    ivec2 ij=min(ivec2(uv),ivec2(7,3));
    int k=ij.y*9+ij.x;
    vec2 t=uv-vec2(ij);
    return mix(mix(levels[k],levels[k+1],t.x),mix(levels[k+9],levels[k+10],t.x),t.y);
  }
  float grain(vec2 p) {
    vec2 q = floor(p * 725.);
    vec3 a = fract(q.xyx * vec3(.1031,.1030,.0973));
    a += dot(a,a.yzx + 33.33);
    return fract((a.x + a.y) * a.z);
  }
  void main(){
    vec3 base=pigment;
    vec3 N=normalize(normal), V=normalize(eye-pos);
    vec3 L=normalize(vec3(-.5,-.75,1.15));
    float diffuse=.66+.3*max(0.,dot(N,L))+.16*N.z+.13*max(0.,dot(N,normalize(vec3(.75,.65,.25))));
    vec3 paint=base*diffuse*mix(1.,.78,dark);
    float rim=pow(1.-max(0.,dot(N,V)),3.);
    vec3 h=normalize(L+V);
    float spec=pow(max(dot(N,h),0.),38.);
    paint+=.09*spec+.035*rim;
    if(kind==1){
      vec2 p=pos.xy;
      float glint=exp(-.84*dot(p,p));
      float a=ambient(p,vec2(.78,.33),.38);
      float b=ambient(abs(p)-vec2(.69,.0),vec2(.053,.35),.062);
      float c=ambient(abs(p)-vec2(.69,.0),vec2(.145,.39),.24);
      vec2 stripes=abs(fract((p+.125)*4.)-.5)/max(fwidth(p*4.),.0001);
      float s=min(stripes.x,stripes.y);
      float line=1.-smoothstep(0.,1.,s);
      paint=mix(vec3(.77,.824,.858),vec3(.124,.202,.259),dark)
        +(glint*.155-line*.038)*(1.-dark*.52);
      paint*=1.-.17*a-.26*b-.10*c;
      float edge=length(p/vec2(2.28,1.68));
      color=vec4(paint,1.-smoothstep(.61,1.,edge));
      return;
    }
    if(kind==2){
      float lines=.025*sin(420.*pos.y+20.*pos.x+sin(pos.x*18.))+.019*sin(24.*pos.z+800.*pos.y);
      paint+=vec3(1.,.58,.33)*(lines+.02*grain(pos.xy));
    }
    if(kind==3){
      float light=lux(pos.xy);
      float p=clamp((light-150.)/75.,0.,6.);
      int k=min(5,int(floor(p)));
      paint=mix(palette[k],palette[k+1],p-float(k));
      float dz=max(fwidth(light),.25);
      float d=abs(fract(light/50.+.5)-.5)*50.;
      paint=mix(paint,vec3(.97,.99,1.),(1.-smoothstep(0.,.97*dz,d))*.32);
    }
    if(kind==4 || kind==5 || kind==6){
      if(top>.5 || (kind==4 && lightType>.5) || (kind==5 && lightType<.5))discard;
      if(kind==6)paint=mix(vec3(.49,.57,.62),vec3(.75,.81,.87),.5+N.x*.5);
      else if(base.r>.99)paint=vec3(1.,.999,.953);
      else {
        float rimLight=1.-smoothstep(2.214,2.264,pos.z);
        paint+=vec3(.62,.62,.55)*rimLight*.6;
        paint+=vec3(.03,.048,.055)*sin(pos.x*160.+.5)*.19;
      }
    }
    if(kind==7){
      float shade=exp(-15.*abs(height-.052-pos.z))+.45*exp(-12.*abs(pos.z-.09));
      paint*=1.-.28*shade;
    }
    color=vec4(paint,1.);
  }`
  const {box,upload,at,project,draw}=fixtureMesh(gl,vert,frag)
  const pale=[205,215,222], silver=[153,171,182], steel=[75,94,112], trim=[48,66,79]
  // Feet, telescoping columns, beam, handset and slab.
  box(0,0,-.016,5,4,.02,pale,1,0,0)
  for(const x of [-.69,.69]){
    for(const y of [-.33,.33])box(x,y,.012,.084,.104,.031,trim,0,0,.02)
    box(x,0,.053,.096,.83,.065,pale,0,0,.034)
    box(x,0,.292,.092,.109,.45,silver,7,0,.012)
    box(x,0,.509,.094,.11,.02,steel,0,0,.01)
    box(x,0,.45,.077,.093,.54,pale,7,.5,.009)
    box(x,0,.563,.067,.08,.342,silver,7,1,.009)
    box(x,0,.717,.084,.754,.048,steel,0,1,.01)
  }
  box(0,0,.716,1.58,.112,.066,steel,0,1)
  box(0,0,.771,1.756,.944,.052,[197,165,127],2,1,.032)
  box(0,0,.797,1.765,.95,.006,[237,229,207],0,1,.034)
  box(0,0,.801,1.60,.80,.001,[255,255,255],3,1,0)
  box(.51,-.469,.733,.22,.068,.044,trim,0,1,.006)
  box(.471,-.504,.735,.059,.003,.02,[18,184,161],0,1)
  for(let i=0;i<3;i++)box(.528+i*.029,-.504,.735,.018,.004,.012,pale,0,1)
  // Two outlines distinguish the lamp types. Both emitters are at 2.20 m.
  for(const x of [-.416,.416])box(x,0,2.507,.006,.006,.386,steel,6)
  box(0,0,2.292,1.05,.156,.045,silver,6,0,.016)
  box(0,0,2.25,1.256,.278,.074,pale,4,0,.016)
  for(const y of [-.075,.075])box(0,y,2.211,1.199,.081,.022,[255,253,244],4)
  box(0,0,2.249,1.137,.385,.063,[103,122,138],5,0,.032)
  box(0,0,2.212,1.139,.385,.024,[255,253,244],5,0,.026)
  upload()
  gl.uniform3fv(at('palette[0]'),measurements.ramp.flat().map(x=>x/255))
  return function render(view,field,height,top,lightType,dark){
    project(canvas,view)
    gl.uniform1f(at('height'),height)
    gl.uniform1f(at('top'),top||view.pitch>61 ?1:0)
    gl.uniform1f(at('dark'),dark?1:0)
    gl.uniform1f(at('lightType'),lightType)
    gl.uniform1fv(at('levels[0]'),field)
    draw()
  }
}

function deskView(onPick,onView) {
  const $=id=>document.getElementById(id)
  const surface=$('view'), mesh=$('mesh'), ink=$('ink'), pen=ink.getContext('2d')
  let paint, top=false, pose, frame=0, active=null, lastDots=[]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
  const home={target:[0,0,1.09],distance:5.7,yaw:24,pitch:35,minPitch:16,maxPitch:87,
    perspective:true,panLimit:.76,minZoomFactor:.46,span:[2.48,2.79]}
  const orbit=createOrbit(surface,home,draw,(_,pt)=>pick(...pt))
  function acquire() {
    try {paint=deskRenderer(mesh)} catch { paint=null }
    surface.dataset.renderer=paint?'webgl2':'plan'
    mesh.hidden=!paint
    if(!paint) top=true
    orbit.enable(!!paint&&!top)
    onView(top,!!paint)
  }
  acquire()
  mesh.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    paint=null; surface.dataset.renderer='plan'; setTop(true)
  })
  mesh.addEventListener('webglcontextrestored',()=>{acquire();setTop(false)})
  function setTop(want) {
    top=want||!paint
    orbit.enable(!top)
    onView(top,!!paint)
    draw()
  }
  function layout() {
    const w=surface.clientWidth,h=surface.clientHeight
    const ratio=Math.min(2,window.devicePixelRatio||1)
    if(!w||!h)return null
    for(const canvas of [mesh,ink]){
      if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
      }
    }
    pen.setTransform(ratio,0,0,ratio,0,0)
    pen.clearRect(0,0,w,h)
    if(top){
      const t=Math.min((w-46)/1.6,(h-135)/.8)
      return {w,h,project:([x,y])=>[w/2+x*t,h/2-y*t],t}
    }
    home.span[1]=w<500?2.89:2.77
    return orbit.view()
  }
  function plan(v){
    const w=v.t*1.6,h=v.t*.8,l=(v.w-w)*.5,r=(v.h-h)*.5
    const cols=192,rows=96
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const lux=measurements.value(pose.field,160*(i+.5)/cols-80,40-80*(j+.5)/rows)
      pen.fillStyle='rgb('+measurements.color(lux)+')'
      pen.fillRect(l+w*i/cols,r+h*j/rows,w/cols+.7,h/rows+.7)
    }
    pen.strokeStyle='rgba(255,255,255,.3)';pen.lineWidth=1
    for(let i=0;i<=8;i++){
      pen.beginPath();pen.moveTo(l+w*i/8,r);pen.lineTo(l+w*i/8,r+h);pen.stroke()
    }
    for(let i=0;i<=4;i++){
      pen.beginPath();pen.moveTo(l,r+h*i/4);pen.lineTo(l+w,r+h*i/4);pen.stroke()
    }
  }
  function line(a,b,stroke,width=1){
    pen.beginPath();pen.moveTo(a[0],a[1]);pen.lineTo(b[0],b[1])
    pen.lineWidth=width;pen.strokeStyle=stroke;pen.stroke()
  }
  function bubble(x,y,t,solid){
    pen.font='650 '+(solid?14:12)+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif'
    const width=pen.measureText(t).width+(solid?22:12),h=solid?29:22
    pen.beginPath();pen.roundRect(x-width/2,y-h/2,width,h,7)
    pen.fillStyle=solid?'#122d3d':'rgba(248,251,253,.92)';pen.fill()
    pen.fillStyle=solid?'#fff':'#263d51';pen.textAlign='center';pen.textBaseline='middle'
    pen.fillText(t,x,y+.5)
  }
  function dims(v,disp) {
    const color=disp?'#c2d6df':'#526c7c'
    if(top){
      const [left,up]=v.project([-.8,.4]),right=v.w-left
      line([left,up-15],[right,up-15],color)
      for(const x of [left,right])line([x,up-19],[x,up-11],color)
      bubble(v.w/2,up-15,'160 cm',false)
      return
    }
    if(v.pitch>57 || v.distance<4.7 || frame || v.w<540)return
    // A projected vertical dimension, outside the sampled grid.
    const low=lastDots.reduce((a,p)=>p[0]<a[0]?p:a)
    const x=low[0]-25, to=v.project([0,0,2.2])[1]
    if(x<28||to<28||low[1]-to<68||low[1]>v.h-34)return
    const split=v.w<510?58:60
    if(x<164 && to<split)return
    line([x,to],[x,low[1]],color)
    for(const y of [to,low[1]])line([x-4,y],[x+4,y],color)
    pen.setLineDash([2,4]);line([x+5,low[1]],[low[0]-6,low[1]],color);pen.setLineDash([])
    bubble(x,(to+low[1])/2, Math.round(220-100*pose.height)+' cm',false)
  }
  function light(v, dark) {
    if(v.pitch>=60||v.distance<4.36)return
    const q=pose.height+.035, a=v.project([-.55,0,2.2]), b=v.project([.55,0,2.2])
    const mid=v.project([0,0,2.2])
    const c=v.project([.78,0,q]),d=v.project([-.78,0,q])
    if(Math.abs(b[0]-a[0])<14)return
    pen.save()
    const opacity=clamp((60-v.pitch)/18,0,1)
    pen.globalAlpha=opacity
    pen.globalCompositeOperation='screen'
    const gradient=pen.createLinearGradient(mid[0],mid[1],v.w/2,(c[1]+d[1])/2)
    gradient.addColorStop(0,dark?'rgba(255,245,193,.24)':'rgba(255,244,169,.60)')
    gradient.addColorStop(.60,dark?'rgba(253,248,207,.055)':'rgba(255,255,225,.18)')
    gradient.addColorStop(1,'rgba(255,255,255,0)')
    pen.beginPath();pen.moveTo(a[0],a[1]);pen.lineTo(b[0],b[1])
    pen.lineTo(c[0],c[1]);pen.lineTo(d[0],d[1]);pen.closePath()
    pen.fillStyle=gradient;pen.fill()
    const edge=active.level===0?.133:.19
    const side=Math.cos(v.yaw*Math.PI/180)<0?1:-1
    pen.shadowColor='#fff5c5';pen.shadowBlur=16
    line(v.project([-.533,side*edge,2.204]),v.project([.533,side*edge,2.204]),'#fffee0',2.1)
    pen.restore()
  }
  function anchor(x,y,sel,v) {
    // Rank candidate labels by the number of covered samples, then leader length.
    let result=[null,null], best=Infinity
    const short=v.w<540
    for(const r of [41,60,84,116,146,184]){
      for(const [dx,dy] of [[0,-1],[0,1],[-.7,-.7],[.7,-.7],[.7,.7],[-.7,.7],[-1,0],[1,0]]){
        const ax=clamp(x+dx*r,45,v.w-45),ay=y+dy*r
        if(ay<18||ay>v.h-18||Math.abs(ay-y)<21&&Math.abs(ax-x)<51)continue
        if(ay<(short&&!top?31:77)&&(ax<194||ax>v.w-190))continue
        if(ay>v.h-86&&(ax<(short?180:244)||ax>v.w-168))continue
        let cost=r+(dy>0?6:0)+Math.abs(dx)*5
        lastDots.forEach(([a,b],i)=>{
          if(i!==sel&&Math.abs(a-ax)<44&&Math.abs(b-ay)<20)cost+=220
        })
        if(cost<best){result=[ax,ay];best=cost}
      }
      if(best<r+5)break
    }
    return result
  }
  function draw(){
    if(!pose||surface.parentElement.hidden)return
    const v=layout()
    if(!v)return
    const dark=document.documentElement.dataset.theme==='dark'
    mesh.hidden=top||!paint
    if(top)plan(v)
    else paint(v,pose.field,pose.height,false,active.level>0?1:0,dark)
    lastDots=pose.field.map((_,i)=>{
      const [x,y]=measurements.xy(i)
      return v.project([x/100,y/100,pose.height+.003])
    })
    const sel=active.point
    if(!top)light(v,dark)
    dims(v,dark)
    lastDots.forEach(([x,y],i)=>{
      const r=i===sel?6:v.w>500?3.25:2.7
      pen.beginPath();pen.arc(x,y,r,0,Math.PI*2)
      pen.fillStyle=i===sel?'#123244':'#f6ffff'
      pen.fill();pen.lineWidth=i===sel?2.6:1.2
      pen.strokeStyle=i===sel?'#ffffff':'rgba(8,44,64,.6)';pen.stroke()
    })
    const [x,y]=lastDots[sel]
    if(!frame&&x>0&&x<v.w&&y>0&&y<v.h){
      const [ax,ay]=anchor(x,y,sel,v)
      if(ax!==null){
        line([x,y],[ax,ay],'rgba(255,255,255,.7)',3.4)
        line([x,y],[ax,ay],'#123044',1.6)
        bubble(ax,ay,Math.round(pose.field[sel])+' lx',true)
      }
    }
    surface.dataset.point=String(sel)
    surface.dataset.pos=lastDots[sel].slice(0,2).map(n=>n.toFixed(2)).join(',')
    surface.dataset.pose=top?'plan':[v.yaw,v.pitch,v.distance].map(n=>n.toFixed(3)).join('/')
  }
  function update(level,point,animate) {
    const goal={height:measurements.levels[level]/100,field:workplaneSamples[level]}
    const start=pose, change=active?.level!==level
    active={level,point}
    cancelAnimationFrame(frame)
    frame=0
    if(!animate||!change||!start||reduced.matches||top){
      pose=goal;draw();return
    }
    const then=performance.now()
    function move(now){
      const a=clamp((now-then)/380,0,1), u=a*a*(3-2*a)
      // Intermediate geometry eases between observations, without showing invented readings.
      pose={height:start.height+u*(goal.height-start.height),
        field:goal.field.map((b,i)=>start.field[i]+u*(b-start.field[i]))}
      if(a>=1){frame=0;pose=goal}
      else frame=requestAnimationFrame(move)
      draw()
    }
    frame=requestAnimationFrame(move)
  }
  function pick(x,y){
    let closest=-1, distance=Infinity
    lastDots.forEach(([sx,sy],i)=>{
      const d=Math.hypot(x-sx,y-sy)
      if(d<distance){distance=d;closest=i}
    })
    if(closest>=0&&distance<=Math.max(20,Math.min(46,surface.clientWidth/16)))onPick(closest)
  }
  surface.addEventListener('click',e=>{
    if(!top)return
    const r=surface.getBoundingClientRect();pick(e.clientX-r.left,e.clientY-r.top)
  })
  surface.addEventListener('keydown',event=>{
    if(!top||!active)return
    const move={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[event.key]
    if(move){
      event.preventDefault()
      onPick(clamp(active.point+move,0,44))
    }
  })
  new ResizeObserver(draw).observe(surface)
  return {update,draw,setTop,canOrbit:()=>!!paint,top:()=>top,
    turn:d=>orbit.turn(d,0),zoom:f=>orbit.zoom(f),reset(){orbit.reset();setTop(false)}}
}
