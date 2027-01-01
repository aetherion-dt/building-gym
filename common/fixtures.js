'use strict'

// Metre-scale fixtures. Attribute 3 selects a surface treatment and attribute
// 4 is a model-specific channel (moving parts or section groups).
function fixtureMesh(gl,vert,frag){
  function compile(type,src) {
    const shader=gl.createShader(type)
    gl.shaderSource(shader,src)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const program=gl.createProgram()
  gl.attachShader(program,compile(gl.VERTEX_SHADER,vert))
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,frag))
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const vertices=[]
  function box(x,y,z,w,d,h,pigment,kind=0,slide=0,radius=.003) {
    const r=Math.min(w*.5,d*.5,radius), b=Math.min(r*.6,h*.29,.004)
    const tint=pigment.map(t=>t/255)
    const ring=[]
    const steps=radius<.001?1:5
    for(let c=0;c<4;c++) {
      const dx=(c===0||c===3?1:-1)*(w*.5-r), dy=(c<2?1:-1)*(d*.5-r)
      for(let i=0;i<=steps;i++){
        const a=(c+i/steps)*Math.PI/2
        ring.push([x+dx,y+dy,Math.cos(a),Math.sin(a)])
      }
    }
    const v=(q,cut,t,nz)=>[q[0]+q[2]*(r-cut),q[1]+q[3]*(r-cut),t,q[2]*(1-Math.abs(nz)),q[3]*(1-Math.abs(nz)),nz,...tint,kind,slide]
    for(let i=0;i<ring.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length]
      for(const sign of [1,-1]){
        const t=z+sign*h/2, f=v(a,b,t,sign), g=v(c,b,t,sign)
        vertices.push(x,y,t,0,0,sign,...tint,kind,slide,...f,...g)
        if(b){
          const m=v(a,b,t,.77*sign),n=v(c,b,t,.77*sign)
          const u=v(a,0,t-sign*b,.35*sign),j=v(c,0,t-sign*b,.35*sign)
          vertices.push(...m,...n,...u,...u,...n,...j)
        }
      }
      const top=z+h*.5-b, bottom=z-h*.5+b
      const f=v(a,0,top,0),g=v(c,0,top,0),m=v(a,0,bottom,0),n=v(c,0,bottom,0)
      vertices.push(...f,...g,...m,...m,...g,...n)
    }
  }
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  let offset=0
  ;[3,3,3,1,1].forEach((n,i)=>{
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i,n,gl.FLOAT,false,44,offset)
    offset+=4*n
  })
  gl.enable(gl.DEPTH_TEST)
  const locations=new Map()
  function at(key){
    if(!locations.has(key))locations.set(key,gl.getUniformLocation(program,key))
    return locations.get(key)
  }
  let count=0
  function upload(){
    count=vertices.length/11
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW)
    vertices.length=0
  }
  function project(canvas,view){
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clearColor(0,0,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    for (const k of ['target','right','up','forward'])gl.uniform3fv(at(k),view[k])
    gl.uniform3fv(at('eye'),view.target.map((v,i)=>v-view.forward[i]*view.distance))
    gl.uniform2f(at('zoom'),2*view.lens/view.w,2*view.lens/view.h)
    gl.uniform1f(at('distanceToTarget'),view.distance)
  }
  function draw(){gl.drawArrays(gl.TRIANGLES,0,count)}
  return {box,upload,at,project,draw}
}
