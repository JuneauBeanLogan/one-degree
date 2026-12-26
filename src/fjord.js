import * as T from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { V, rgb, Batch, random, tau, clamp } from './kit.js'

const seaLevel=-0.94
function sea(scene, renderer) {
  const hasMirror=renderer.extensions.has('EXT_color_buffer_float')
  const shader={
    name:'Rippled inlet',
    uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0}},
    vertexShader:`
      uniform mat4 textureMatrix;
      varying vec4 uvM;
      varying vec3 P;
      void main(){
        uvM=textureMatrix*vec4(position,1.);
        P=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 uvM;
      varying vec3 P;
      uniform sampler2D tDiffuse;
      uniform float time;
      float hash(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float noise(vec2 p){
        vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main(){
        vec3 view=normalize(cameraPosition-P);
        vec2 uv=mat2(.8,.6,-.6,.8)*P.xz;
        float dist=length(cameraPosition-P);
        float n=noise(uv*vec2(.7,3.8)+vec2(time*.26,-time*.6));
        float s=noise(uv*vec2(1.6,9.)+time*.47);
        float b=noise(uv*vec2(.18,.5)-time*.11);
        float m=n*.52+s*.29+b*.19;
        vec2 ripple=vec2(n-s, m-.5)*vec2(.012,.075);
        vec2 co=uvM.xy/max(.0001,uvM.w);
        vec3 reflec=texture2D(tDiffuse,clamp(co+ripple,0.001,.999)).rgb;
        #ifndef MIRROR
          reflec=vec3(.47,.73,.82)*(.58+.52*m);
        #endif
        float f=pow(1.-clamp(view.y,0.,1.),3.);
        vec3 water=mix(vec3(.007,.115,.139),vec3(.015,.445,.42),.32+ .40*b + .28*m);
        vec3 c=mix(water,reflec,.24+.63*f);
        c*=.79+.41*m;
        float shadow=length(max(abs(P.xz-vec2(-.6,-.45))-vec2(8.35,16.9),vec2(0)));
        c*=.48+.52*smoothstep(0.,1.9,shadow);
        float sheen=dot(normalize(vec3(.86,0.,.4)),normalize(-view*vec3(1.,0.,1.)));
        float glint=smoothstep(.70,.76,m)*(.12+1.4*pow(max(sheen,0.),24.));
        c+=vec3(1.,.91,.64)*glint*(1.-smoothstep(42.,95.,dist));
        c=mix(c,vec3(.61,.83,.84),smoothstep(38.,175.,dist)*.78);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }
  const lake=new Reflector(new T.PlaneGeometry(560,560), {textureWidth:720,textureHeight:440,multisample:0,shader})
  lake.position.y=seaLevel
  lake.rotation.x=-Math.PI/2
  lake.renderOrder=1
  const renderMirror=lake.onBeforeRender
  const prev=new T.Matrix4(),proj=new T.Matrix4()
  if(hasMirror) lake.material.defines.MIRROR=1
  lake.onBeforeRender=(r,s,c)=>{
    if(!hasMirror || (prev.equals(c.matrixWorld) && proj.equals(c.projectionMatrix) && !lake.forceUpdate)) return
    prev.copy(c.matrixWorld);proj.copy(c.projectionMatrix)
    renderMirror.call(lake,r,s,c)
  }
  if(!hasMirror) lake.material.uniforms.tDiffuse.value=null
  scene.add(lake)
  return t=>{ lake.material.uniforms.time.value=t }
}

function sky(scene) {
  const sphere=new T.Mesh(new T.SphereGeometry(395,40,24),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 dir;
      void main(){
        vec3 d=normalize(dir);
        vec3 sun=normalize(vec3(.85,.285,.46));
        float x=max(0.,dot(d,sun));
        vec3 c=mix(vec3(.91,.94,.85),vec3(.11,.52,.76),smoothstep(-.065,.46,d.y));
        c+=vec3(.38,.20,.045)*pow(x,18.)+vec3(1.,.72,.34)*pow(x,275.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  sphere.renderOrder=-2
  scene.add(sphere)
}

function mountains(scene, rand) {
  const geo=new Batch()
  // Triangulate broken volcanic ridges. Each crest gets a leeward snow line.
  for(let tier=0;tier<3;tier++) {
    const R=[144,98,68][tier], N=270, rows=10
    let prev
    const peak = a=> 0.53+0.21*Math.cos(a*9+tier*7)+0.15*Math.cos(a*17+tier)+0.14*Math.sin(a*31+tier*2)+.055*Math.cos(a*53+tier)
    const rough = Array.from({length:N},()=>rand())
    for(let j=0;j<=rows;j++){
      const row=[], f=j/rows
      for(let i=0;i<N;i++) {
        const a=tau*i/N
        const theta=a + .038*Math.sin(a*8+tier+f*1.2) + rand()*.011
        const dist=R*(1+f*.32+Math.sin(a*17+tier)*.035+rough[i]*.042+rand()*.017)
        const cap=peak(a+tier*2)+rough[i]*.07
        const h=-2 + R*f*([.39,.265,.115][tier]*(cap+.21)+(rand()-.5)*.028)
        const p=V(Math.cos(theta)*dist,h,Math.sin(theta)*dist)
        row.push(p)
      }
      if(prev) {
        const face=(p,q,r)=>{
          const level=(p.y+q.y+r.y)/R/3
          const col=rgb(['#5f8698','#426779','#255663'][tier])
          const snow=tier<2 && level>(tier===0?.231:.188)+(rand()-.5)*.046+Math.sin(q.x*.33+q.z*.31)*.025
          if(snow) col.set('#f3fcff')
          else col.lerp(rgb('#b5cbd3'),clamp((level-.08)*2.4))
          col.multiplyScalar(.87+rand()*.19)
          geo.tri(p,q,r,col)
        }
        for(let i=0;i<N;i++){
          const k=(i+1)%N
          face(prev[i],row[i],row[k]);face(prev[i],row[k],prev[k])
        }
      }
      prev=row
    }
  }
  geo.build(scene,false)
}

function pine(g,x,y,z,h,rand) {
  const trunk=0.028*h
  g.pole(V(x,y,z),V(x,y+h*.73,z),trunk,0x654737,trunk*.25,5)
  const base=rgb(['#0b3a39','#124c42','#1f5644','#317256','#153c3b'][Math.floor(rand()*5)])
  const wide=(.135+rand()*.07)*h
  const n=6
  for(let i=0;i<4;i++) {
    const t=i/4, r=wide*(1.0-t*.8)
    const p=V(x,y+h*(.67+.11*i),z)
    const col=base.clone().multiplyScalar(.73+i*.21)
    const ring=[]
    for(let j=0;j<n;j++) {
      const phi=i*1.3+tau*j/n
      ring.push(V(x+Math.cos(phi)*r,y+h*(.14+t*.77+.057*rand()),z+Math.sin(phi)*r))
    }
    for(let j=0;j<n;j++) g.tri(ring[(j+1)%n],ring[j],p,col)
  }
}
function beacon(g,x,y,z,h) {
  const white=0xffefcf,red=0xd64428,ink=0x16323a
  const pole=(a,b,r,end,c)=>g.pole(V(x,y+a*h,z),V(x,y+b*h,z),r*h,c,end*h,14)
  pole(0,.46,.17,.129,white);pole(.46,.69,.129,.11,red);pole(.69,.87,.11,.096,white)
  pole(.865,.902,.135,.135,ink);pole(.90,1.012,.077,.077,0xffc956);pole(1.01,1.10,.12,.012,red)
  pole(1.09,1.17,.012,.009,ink)
  for(let j=0;j<8;j++){
    const p=j*tau/8
    for(const [d,to] of [[.124,.974],[.073,1.012]]){
      const x0=x+Math.cos(p)*h*d, z0=z+Math.sin(p)*h*d
      g.pole(V(x0,y+.9*h,z0),V(x0,y+to*h,z0),h*.004,ink,undefined,5)
    }
  }
  g.ring(V(x,y+.974*h,z),.124*h,h*.005,ink,[Math.PI/2,0,0])
  g.box(x-.166*h,y+.105*h,z,.03*h,.21*h,.094*h,red)
}
function cabin(g,x,y,z,s,red) {
  const trim=0xffedc9
  g.box(x,y+.86*s,z,2.5*s,1.8*s,3.4*s,red)
  for(let i of [-1,1]){
    g.box(x+i*.74*s,y+2.13*s,z,1.80*s,.14*s,3.75*s,0x273c43,[0,0,-i*.51])
    for(let j of [-1,1]) g.box(x+i*1.22*s,y+.88*s,z+j*1.68*s,.13*s,1.76*s,.13*s,trim)
    for(let j of [-1,0,1]){
      g.box(x+i*1.268*s,y+1.04*s,z+j*1.07*s,.07*s,.84*s,.69*s,trim)
      g.box(x+i*1.308*s,y+1.04*s,z+j*1.07*s,.025*s,.69*s,.54*s,0x335966)
    }
    g.tri(V(x-1.25*s,y+1.745*s,z+i*1.7*s),V(x+1.25*s,y+1.745*s,z+i*1.7*s),V(x,y+2.57*s,z+i*1.7*s),red)
  }
  g.box(x+.72*s,y+2.53*s,z+.8*s,.39*s,1.2*s,.44*s,0x97402a)
}
function islands(scene,rand) {
  const land=new Batch(), close=new Batch()
  function island(x,z,rx,rz,h,count,feature=''){
    const g=feature?close:land
    const y0=seaLevel
    g.ellip(x,y0-.08,z,rx*1.1,h,rz*1.1,0x53646a,[0,0,0],1)
    g.ellip(x,y0+.15,z,rx,h,rz,0x657044,[0,0,0],1)
    for(let i=0;i<26;i++){
      const a=i*tau/26,sz=(.12+.18*rand())*Math.min(rx,rz)
      g.ellip(x+Math.cos(a)*rx,y0+sz*.19,z+Math.sin(a)*rz,sz*1.23,sz*(.7+rand()*.3),sz,
        rgb(0x49606a).multiplyScalar(.68+rand()*.6),[rand(),a,rand()*.35])
    }
    for(let i=0;i<count;i++){
      const a=rand()*tau,d=Math.sqrt(rand())*.93
      const xo=Math.cos(a)*d*rx, zo=Math.sin(a)*d*rz
      if(feature==='beacon' && xo<1.5 && zo>-.8) continue
      if(feature==='lodge' && xo<1.2 && Math.abs(zo)<5.8) continue
      pine(g,x+xo,y0-.22+h*Math.sqrt(1-d*d)*.92,z+zo,(1.65+rand()*4.1)*(feature?.93:1.22),rand)
    }
    if(feature==='beacon'){
      beacon(g,x-1,y0+h-.05,z+.6,6.1)
      cabin(g,x-1,y0+h-.60,z+3.4,.73,0x9b3021)
    }
    if(feature==='lodge') {
      cabin(g,x-1.35,y0+h-.18,z,.96,0xb93829)
      cabin(g,x-.38,y0+h-.36,z-4.1,.73,0xdee2ce)
      g.box(x-5.1,y0+.48,z,6.7,.24,1.45,0xb47e56)
      for(let j=0;j<3;j++)for(let i of [-1,1])g.box(x-4-j*2,y0+.28,z+i*.69,.14,1.2,.14,0x593e2e)
    }
  }
  for(let i=0;i<15;i++) {
    const a=i*tau/15,d=53+rand()*5
    island(d*Math.cos(a),d*Math.sin(a),9+rand()*5,8+rand()*7,2+rand()*2.1,42)
  }
  island(27,-7,5,7,1.43,36,'lodge')
  island(6,32,6,6,1.62,22,'beacon')
  island(39,10,7,7,1.35,29)
  island(-32,14,6,7,1.8,28)
  island(-4,-37,11,5,1.6,28)
  land.build(scene,false)
  close.build(scene,false)
}
function sailboat(scene,x,z,h,turn){
  const g=new Batch(),boat=new T.Group()
  g.ellip(0,0,0,.56,.43,1.9,0xfff7cc,[0,0,0],1)
  g.box(0,.38,-.3,.73,.34,1.2,0x365963)
  g.pole(V(0,.35,0),V(0,5.3,0),.035,0xe9e1d1)
  g.tri(V(0,1,0),V(.34,1,-1.86),V(0,5.24,0),0xfff1ce)
  g.tri(V(.02,.76,.19),V(.16,.73,1.74),V(0,4.62,.15),0xf75932)
  g.tri(V(0,5.25,0),V(0,5.0,0),V(.15,5.15,-.64),0xf7491c)
  g.build(boat,false)
  boat.scale.setScalar(h)
  boat.rotation.y=turn; scene.add(boat)
  return t=>{boat.position.set(x+Math.sin(t*.09)*.5,seaLevel+.08+.044*Math.sin(x+t*1.9),z);boat.rotation.z=.049*Math.sin(t+z)}
}
function gulls(scene,rand){
  const group=new T.Group();scene.add(group)
  const birds=[]
  for(let j=0;j<9;j++){
    const g=new Batch(),bird=new T.Group()
    for(const i of [-1,1]){
      g.tri(V(0,0,-.12),V(i*.34,.13,0),V(0,0,.14),0xfff4da)
      g.tri(V(0,0,-.1),V(i*.34,.13,0),V(i*.62,-.09,-.19),0xedd9b7)
      g.tri(V(i*.62,-.09,-.19),V(i*.34,.13,0),V(i*.73,-.16,-.21),0x243646)
    }
    g.build(bird,false)
    group.add(bird)
    birds.push({bird,shift:rand()*7,r:21+rand()*12,h:4+rand()*5})
  }
  return t=>birds.forEach(({bird,shift,r,h},i)=>{
    const a=.09*t+shift
    bird.position.set(r*Math.cos(a),h+Math.sin(shift+t*.66),r*Math.sin(a))
    bird.rotation.set(.03,-a,-.23+.17*Math.sin(i+t))
    bird.scale.y=.62+Math.sin(i+t*3.1)*.4
  })
}
export function fjord(scene,renderer) {
  const rand=random(20270105)
  scene.fog=new T.FogExp2(0xb3d3d4,.0078)
  sky(scene); mountains(scene,rand); islands(scene,rand)
  const update=[sea(scene,renderer),gulls(scene,rand),sailboat(scene,26,7,.88,-1),sailboat(scene,-8,31,1.04,1.3),sailboat(scene,-27,-14,.86,-.5)]
  return t=>{for(const fn of update)fn(t)}
}
