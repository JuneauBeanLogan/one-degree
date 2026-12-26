import * as T from 'three'
import { clamp, V, texture, random, tau, smooth } from './kit.js'
import { field, SIZE } from './field.js'
import { onPath } from './flight.js'

const acid=0xeaff49, warm=0xfff6e4, lineColor=0x22302a
const xyz=p=>V(p.x,p.y,p.z)
const mesh=(parent,geometry,material)=>{
  const m=new T.Mesh(geometry,material);parent.add(m);return m
}
const flat=(color,opacity=1)=>new T.MeshBasicMaterial({
  color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide, fog:false
})
function groundCircle(root,geometry,col,alpha=1){
  const m=mesh(root,geometry,flat(col,alpha))
  m.rotation.x=-Math.PI/2
  return m
}

function ribbon(parent,shot,r,color,opacity,dash=false) {
  // Triangulated tubes hold their width in WebGL on phones and laptops.
  const points=shot.path.filter((_,i)=>i%6===0).map(xyz)
  if(points.at(-1).distanceTo(xyz(shot.end))>.001) points.push(xyz(shot.end))
  const curve=new T.CatmullRomCurve3(points)
  const n=144, sides=6
  const geom=new T.TubeGeometry(curve,n,r,sides,false)
  const obj=mesh(parent,geom,flat(color,opacity))
  if(dash) {
    const ids=[]
    for(let i=0;i<n;i++) if(i%5<3) for(let j=0;j<6*sides;j++) ids.push(geom.index.getX(i*6*sides+j))
    geom.setIndex(ids)
  }
  obj.renderOrder=color===lineColor?5:opacity>.5?8:6
  return fraction=>geom.setDrawRange(0, Math.round(geom.index.count*clamp(fraction)/(6*sides))*6*sides)
}
function ballModel(parent) {
  const group=new T.Group();parent.add(group)
  const ball=mesh(group,new T.SphereGeometry(.095,30,18),new T.MeshLambertMaterial({color:0xe6ff25,emissive:0xb4cb1d}))
  const seam=new T.Curve()
  seam.getPoint=f=>{
    const a=f*tau,b=.72*Math.cos(2*a)
    return V(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b)).multiplyScalar(.095)
  }
  mesh(ball,new T.TubeGeometry(seam,72,.0047,5,true),flat(0xfffce8))
  const halo=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,map:texture(64,64,c=>{
    const g=c.createRadialGradient(32,32,9,32,32,32)
    g.addColorStop(0,'#edff9a9e');g.addColorStop(.4,'#e0ff5337');g.addColorStop(1,'#e0ff5300')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  })}))
  halo.scale.set(.69,.69,.69);group.add(halo)
  const reticle=new T.Sprite(new T.SpriteMaterial({depthWrite:false,transparent:true,map:texture(128,128,c=>{
    c.beginPath();c.arc(64,64,49,0,tau);c.strokeStyle='rgba(16,43,41,.35)';c.lineWidth=12;c.stroke()
    c.strokeStyle='#fbffe5';c.lineWidth=6;c.stroke()
    c.beginPath();c.arc(64,64,22,0,tau);c.fillStyle='#eaff42';c.fill()
  })}))
  reticle.renderOrder=10
  reticle.scale.setScalar(.78)
  group.add(reticle)
  const shadow=groundCircle(parent,new T.CircleGeometry(.126,20),lineColor,.42)
  shadow.scale.y=.8
  return (p,t,w,moving)=>{
    reticle.visible=moving
    group.position.copy(p);ball.rotation.x=t*w
    group.position.y=Math.max(.094,p.y)
    if(!moving && p.y>.5 && t>0)group.position.z-=.094
    shadow.position.set(p.x-p.y*.17,.022,p.z-p.y*.12)
    shadow.material.opacity=.55/(1+.69*p.y)
  }
}
function dustCloud(root,shot) {
  const r=random(573),g=new T.BufferGeometry(),n=54
  const pos=new T.BufferAttribute(new Float32Array(n*3),3)
  g.setAttribute('position',pos)
  const velocities=Array.from({length:n},()=>V((r()-.5)*2.1,1.1+1.4*r(),r()*3.1))
  const mat=new T.PointsMaterial({size:.047,color:0xffce94,transparent:true,depthWrite:false})
  const dots=new T.Points(g,mat)
  dots.frustumCulled=false;root.add(dots)
  return t=>{
    dots.visible=t>=0 && t<.56 && shot.call!=='Net'
    if(!dots.visible) return
    mat.opacity=.8*(1-smooth(t/.56))
    for(const [i,v] of velocities.entries()){
      pos.setXYZ(i,shot.end.x+t*v.x,.02+Math.max(0,t*(v.y-5.7*t)),shot.end.z+v.z*t)
    }
    pos.needsUpdate=true
  }
}
function trace(root,shot,ghost=false){
  const group=new T.Group();root.add(group)
  const color=ghost?warm:acid
  const path=ribbon(group,shot,ghost?.029:.042,color,ghost?.95:.999,ghost)
  const glow=ribbon(group,shot,ghost?.046:.083,color,ghost?.12:.23,ghost)
  const outline=ribbon(group,shot,ghost?.042:.057,lineColor,ghost?.16:.34,ghost)
  const pin=new T.Group();group.add(pin)
  pin.position.copy(shot.end)
  if(shot.call!=='Net') {
    pin.position.y=.016
    groundCircle(pin,new T.RingGeometry(.235,.306,40),color)
    groundCircle(pin,new T.CircleGeometry(.22,32),color,.21)
    groundCircle(pin,new T.CircleGeometry(.079,22),color)
  } else {
    pin.position.z-=.03
    mesh(pin,new T.RingGeometry(.21,.275,40),flat(color))
  }
  const pulse=mesh(pin,new T.RingGeometry(.27,.30,40),flat(color,.85))
  if(shot.call!=='Net') pulse.rotation.x=-Math.PI/2
  const drawBall=ghost?null:ballModel(group)
  const dust=ghost?null:dustCloud(group,shot)
  return (t,clock,mode)=>{
    const f=mode==='play'?clamp(t/shot.end.t):1
    path(f);glow(f);outline(f)
    pin.visible=f>=1
    const phase=(clock*.69)%1
    pulse.scale.setScalar(.99+phase*1.28)
    pulse.material.opacity=(1-phase)**2
    if(!ghost) {
      const p=onPath(shot,t)
      drawBall(p,t,shot.w,t>0 && t<shot.end.t)
      dust(mode==='play'?t-shot.end.t:-1)
      return p
    }
  }
}

function multitude(parent) {
  const {calls,counts,stops,position}=field()
  const lines=[],colors=[],ages=[],weights=[]
  const hues=[0xff7251,0xd7ff4f,0x86ecff].map(v=>new T.Color(v))
  const endGeometry=new T.BufferGeometry(),dots=[],tipColors=[]
  // Score every combination. Draw a regular subset so the court remains visible.
  for(let i=0;i<SIZE;i+=20)for(let j=0;j<SIZE;j+=20) {
    const color=hues[calls[i*SIZE+j]]
    dots.push([i,j])
    tipColors.push(color.r,color.g,color.b)
    if(i%100!==0&&j%200!==0)continue
    const stop=stops[i*SIZE+j]
    const n=48, outer=i===0||j===0||j===1000||i===1000
    const density=outer?.41:(i%200===0&&j%100===0?.23:.065)
    for(let a=0;a<n;a++)for(const b of [a,a+1]){
      const t=b*stop/n,p=position(i,j,t)
      lines.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b)
      ages.push(t);weights.push(density)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(lines,3))
  g.setAttribute('col',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('age',new T.Float32BufferAttribute(ages,1))
  g.setAttribute('strength',new T.Float32BufferAttribute(weights,1))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
    vertexShader:`attribute vec3 col;attribute float age;attribute float strength;varying vec3 dye;varying vec2 meta;
      void main(){ dye=col;meta=vec2(age,strength);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 dye;varying vec2 meta;uniform float clock;
      void main(){
        if(meta.x>clock)discard;
        float tail=smoothstep(.12,.45,meta.x);
        float a=meta.y*mix(.16,.76,tail)+.48*exp(-max(0.,clock-meta.x)*32.);
        gl_FragColor=vec4(dye,a);
        #include <colorspace_fragment>
      }`
  })
  const curves=new T.LineSegments(g,mat)
  const tips=new T.BufferAttribute(new Float32Array(dots.length*3),3)
  endGeometry.setAttribute('position',tips)
  endGeometry.setAttribute('color',new T.Float32BufferAttribute(tipColors,3))
  const points=new T.Points(endGeometry,new T.PointsMaterial({
    size:.186,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,
    map:texture(32,32,c=>{
      c.beginPath();c.fillStyle='#546d72';c.arc(16,16,15,0,tau);c.fill()
      c.beginPath();c.fillStyle='#ffffff';c.arc(15,15,12,0,tau);c.fill()
    })
  }))
  points.frustumCulled=false;points.renderOrder=4
  parent.add(curves,points)
  let prev=-1
  return {counts,draw(time){
    curves.visible=points.visible=time>=0
    if(time<0||time===prev)return
    prev=time;mat.uniforms.clock.value=time
    for(let k=0;k<dots.length;k++){
      const [i,j]=dots[k],p=position(i,j,time)
      tips.setXYZ(k,p.x,p.y+.014,p.z)
    }
    tips.needsUpdate=true
  }}
}
function clear(group){
  group.traverse(m=>{
    if(m.isMesh||m.isPoints)m.geometry.dispose()
    if(m.material){m.material.map?.dispose();m.material.dispose()}
  })
  group.clear()
}
export function paths(scene){
  const traces=new T.Group()
  scene.add(traces)
  let chosen,ref,cloud
  return {
    set(shot,ghost) {
      clear(traces)
      chosen=trace(traces,shot)
      ref=ghost?trace(traces,ghost,true):null
    },
    initFan(){
      if(!cloud) {cloud=multitude(scene);cloud.draw(-1)}
      return cloud.counts
    },
    draw(time,clock,mode,multiTime){
      cloud?.draw(multiTime)
      ref?.(time,clock,'rest')
      return chosen(time,clock,mode)
    }
  }
}
