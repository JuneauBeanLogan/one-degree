import * as T from 'three'
import { V, rgb, Batch, random, texture, panel, tau } from './kit.js'
import { COURT as C, netHeight } from './flight.js'

const blue=0x123740, green=0x1f6158, white=0xfff6de, red=0xf04e2c, wood=0xc99362
const H=16, W=7.65
function paintClay() {
  const rng=random(120)
  return texture(1536,3072,(ctx,w,h)=>{
    ctx.fillStyle='#bb5234'
    ctx.fillRect(0,0,w,h)
    const X=x=>Math.round((.5+x/(2*W))*w), Z=z=>Math.round((.5+z/(2*H))*h)
    const rect=(x,z,w,h,c)=>{
      ctx.fillStyle=c
      ctx.fillRect(X(x),Z(z),X(x+w)-X(x),Z(z+h)-Z(z))
    }
    rect(-C.tram,-C.end,2*C.tram,2*C.end,'#db6037')
    const shade = ctx.createLinearGradient(0,0,w,h)
    shade.addColorStop(0,'#ffad7633');shade.addColorStop(.52,'#e8732a10');shade.addColorStop(1,'#94270e24')
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h)
    for(let i=0;i<300;i++){
      ctx.fillStyle=rng()>.5?'#ffc28f06':'#68190606'
      ctx.fillRect(rng()*w,0,30+rng()*40,h)
    }
    for(let i=0;i<16000;i++){
      const x=rng()*w,z=rng()*h
      ctx.fillStyle=rng()<.5?'#ffd0a812':'#611c0312'
      ctx.fillRect(x,z,rng()*2.6,rng()*24)
    }
    for(let i=0;i<420;i++){
      ctx.save()
      const z=(rng()-.5)*6.3+(rng()>.5?-11.8:11.8)
      ctx.translate(X((rng()-.5)*8),Z(z))
      ctx.rotate(rng()*tau);ctx.strokeStyle=rng()>.5?'#ffe0b521':'#82371d26'
      ctx.lineWidth=rng()*3+1
      for(let j=0;j<5;j++){
        ctx.beginPath();ctx.moveTo(2*j,0);ctx.lineTo(2*j+1,rng()*36+15);ctx.stroke()
      }
      ctx.restore()
    }
    const pixels=ctx.getImageData(0,0,w,h)
    for(let j=0;j<pixels.data.length;j+=4) {
      const noise=(rng()-.5)*35
      for(let k=0;k<3;k++) pixels.data[j+k]+=noise
    }
    ctx.putImageData(pixels,0,0)
    for(const dir of [-1,1]) {
      ctx.save()
      ctx.translate(w/2,Z(14.1*dir))
      ctx.rotate(dir<0?Math.PI:0)
      ctx.font='700 102px Sport, sans-serif';ctx.textAlign='center'
      ctx.textBaseline='middle';ctx.fillStyle='#fff0c9c0'
      ctx.scale(1.26,1)
      ctx.fillText('A L A S K A',0,0)
      ctx.restore()
    }
  })
}
function boards(g,scene){
  const r=random(387)
  const color=()=>rgb(wood).multiplyScalar(.77+.37*r())
  g.box(0,-.14,0,W*2+.18,.27,H*2+.14,0x97432a)
  g.box(0,-.55,0,16.85,.84,33.98,0x503931)
  for(let i=0;i<145;i++){
    const z=(i-72)*.236
    for(const d of [-1,1])g.box(d*8.095,-.079,z,.89,.143,.226,color())
  }
  for(let i=0;i<66;i++)for(const d of [-1,1]){
    g.box((i-32.5)*.232,-.079,d*16.54,.22,.143,1.08,color())
  }
  for(const d of [-1,1]){
    g.box(d*8.53,-.19,0,.16,.40,34.32,0x87513b)
    g.box(d*8.52,-.018,0,.17,.068,34.36,0xe5b17b)
    g.box(0,-.19,d*17.1,17.15,.36,.16,0x926142)
    g.box(0,-.03,d*17.09,17.22,.062,.19,0xe5b17b)
    for(let j=0;j<13;j++){
      const z=(j-6)*2.76
      g.pole(V(d*8.56,-1.12,z),V(d*8.56,.29,z),.126,0x604235)
      g.pole(V(d*8.56,.26,z),V(d*8.56,.324,z),.14,0xe4c090)
      if(j%2===1){
        g.ring(V(d*8.7,-.39,z),.28,.095,0x26353b,[0,Math.PI/2,0],1,14)
        g.box(d*8.69,-.07,z,.072,.42,.06,white)
      }
    }
    for(let i=-3;i<=3;i++){
      g.pole(V(i*2.3,-1.2,d*17.19),V(i*2.3,.24,d*17.19),.132,0x775240)
      g.pole(V(i*2.3,.24,d*17.19),V(i*2.3,.29,d*17.19),.142,0xe9c98c)
    }
  }
  const floor=new T.Mesh(new T.PlaneGeometry(W*2,H*2),new T.MeshLambertMaterial({map:paintClay()}))
  floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
  for(const d of [-1,1]){
    for (const x of [C.tram,C.singles]) g.box(d*(x-.025),.003,0,.05,.008,2*C.end,white)
    g.box(0,.004,d*(C.end-.045),2*C.tram,.008,.09,white)
    g.box(0,.004,d*(C.service-.025),2*C.singles,.008,.05,white)
    g.box(0,.005,d*(C.end-.14),.05,.008,.1,white)
  }
  g.box(0,.004,0,.05,.008,2*C.service,white)
}
function net(g,scene) {
  const positions=[],uv=[],index=[]
  const grid=texture(64,64,(c,w,h)=>{
    c.fillStyle='#0d2026';c.fillRect(0,0,w,h)
    c.fillStyle='#657479';c.fillRect(0,0,6,h);c.fillRect(0,0,w,6)
    c.clearRect(6,6,w-6,h-6)
  })
  grid.wrapS=grid.wrapT=T.RepeatWrapping;grid.repeat.set(215,16)
  const n=60
  for(let i=0;i<=n;i++) {
    const x=(i/n*2-1)*C.post,y=netHeight(x)
    positions.push(x,.04,0,x,y-.046,0)
    uv.push(i/n,0,i/n,1)
    const j=i*2
    if(i<n){
      index.push(j,j+2,j+1,j+1,j+2,j+3)
      const k=2*C.post/n,next=netHeight(x+k)
      g.box(x+k/2,(y+next)/2-.032,0,k+.004,.065,.028,white,[0,0,Math.atan((next-y)/k)])
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geom.setIndex(index);geom.computeVertexNormals()
  const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({map:grid,transparent:true,side:T.DoubleSide,depthWrite:false}))
  mesh.renderOrder=2
  scene.add(mesh)
  // A second, translucent surface gives the woven net weight at a distance.
  const veil=new T.Mesh(geom,new T.MeshBasicMaterial({color:0x11252b,opacity:.24,transparent:true,side:T.DoubleSide,depthWrite:false}))
  scene.add(veil)
  g.box(0,.47,0,.05,.92,.039,white)
  for(const d of [-1,1]) {
    const x=C.post*d
    g.pole(V(x,0,0),V(x,1.11,0),.065,blue)
    g.pole(V(x,1.08,0),V(x,1.14,0),.069,0xe7bf72)
    g.box(x,.04,0,.24,.08,.26,blue)
    g.box(x,.68,.115,.073,.071,.18,0xc6c3aa)
  }
}
function seat(g,x,z,d) {
  const metal=0x224441
  for(let j=0;j<5;j++) {
    g.box(x+(j-2)*.103,.45,z,.09,.07,2.12,white)
    g.box(x+d*(.25+j*.018),.57+j*.112,z,.064,.084,2.12,white)
  }
  for(const s of [-.85,.85]){
    g.box(x,.4,z+s,.62,.053,.064,metal)
    g.box(x+d*.295,.70,z+s,.068,.67,.044,metal,[0,0,-d*.14])
    for(const side of [-1,1])g.box(x+side*.19,.21,z+s,.056,.42,.061,metal)
  }
  g.box(x,.5,z+.48,.54,.04,.47,0x227083)
  g.box(x-d*.27,.35,z+.48,.05,.3,.47,0x227083)
  g.box(x-d*.26,.26,z+.48,.088,.058,.48,white)
  g.ellip(x-d*.74,.18,z-.38,.236,.203,.62,blue,[0,.15,.06],1)
  g.ellip(x-d*.74,.25,z-.38,.237,.133,.59,red,[0,.15,.06])
  for(let i=0;i<2;i++){
    const xx=x-d*.45,zz=z+.87+i*.16
    g.pole(V(xx,0,zz),V(xx,.29,zz),.062,i?0x38b3cc:white)
    g.pole(V(xx,.29,zz),V(xx,.34,zz),.041,blue)
  }
}
function chair(g,x,z){
  for(const d of [-1,1]){
    for(const f of [-1,1])g.pole(V(x+.53*d,0,z+.43*f),V(x+.33*d,2,z+.33*f),.041,green)
    g.pole(V(x-.32,2,z+.32*d),V(x-.32,2.38,z+.32*d),.025,white)
    g.pole(V(x-.32,2.38,z+.32*d),V(x+.32,2.38,z+.32*d),.027,white)
  }
  for(let i=0;i<6;i++)g.box(x-.5+i*.026,.21+i*.306,z,.2,.055,.78,white)
  g.box(x,2,z,.76,.09,.76,white)
  g.box(x+.34,2.33,z,.075,.72,.74,green,[0,0,-.12])
  g.box(x+.14,1,z,.55,1.78,.71,green)
  g.pole(V(x+.44,0,z),V(x+.44,3.44,z),.036,white)
  for(let i=0;i<12;i++){
    const a=tau*i/12,b=tau*(i+1)/12
    const rim=(a,h)=>V(x+1.14*Math.cos(a),h,z+1.14*Math.sin(a))
    const col=i%2?0xef582e:white
    g.tri(V(x,3.63,z),rim(a,3.18),rim(b,3.18),col)
    g.tri(rim(a,3.18),rim(b,3.18),rim(b,3.02),col)
    g.tri(rim(a,3.18),rim(b,3.02),rim(a,3.02),col)
  }
}
function endScreen(g,scene,dir) {
  const z=dir*16.54
  for(let i=-4;i<=4;i++){
    const x=1.9*i
    g.pole(V(x,0,z),V(x,1.45,z),.038,blue)
    if(i<4) g.box(x+.95,.74,z,1.88,1.22,.08,i%2?0x18483e:0x1a5046)
  }
  g.box(0,1.36,z,15.25,.044,.1,0xe6e4c4)
  const signage=texture(2048,128,(ctx,w,h)=>{
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff8d9'
    ctx.font='italic 800 84px Sport,sans-serif'
    ctx.fillText('EXTRA SET',w*.5,h*.5)
    ctx.font='700 43px Sport,sans-serif'
    for(const side of [-1,1]) ctx.fillText('O N E   D E G R E E',w*(.5+side*.34),h/2)
  })
  panel(scene,signage,14.8,1.03,V(0,.75,z-dir*.046),[0,dir===1?Math.PI:0,0])
}
function flags(g,scene) {
  const pennants=[]
  for(const d of [-1,1])for(const s of [-1,1]){
    const x=8.24*d,z=s*15.67
    g.pole(V(x,0,z),V(x,3.8,z),.038,white,.022,8)
    g.ellip(x,3.8,z,.072,.072,.072,0xd99f54)
    const geo=new T.PlaneGeometry(1.38,.72,14,3)
    const mesh=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,color:d*s===1?0xff572c:0xf3e8c5}))
    const pos=geo.attributes.position
    for(let i=0;i<pos.count;i++) {
      const f=pos.getX(i)/1.38+.5
      pos.setX(i,f*1.38);pos.setY(i,pos.getY(i)*(1-.94*f))
    }
    mesh.position.set(x,3.37,z);mesh.rotation.y=2.7;scene.add(mesh)
    pennants.push(mesh)
  }
  return t=>pennants.forEach((flag,j)=>{
    const pos=flag.geometry.attributes.position
    for(let i=0;i<pos.count;i++){
      const f=pos.getX(i)
      pos.setZ(i,f*.1*Math.sin(t*4.2-f*5+j))
    }
    pos.needsUpdate=true
  })
}
function tender(g) {
  const x=-9.53,z=6.2
  const y=-.83
  g.ellip(x,y,z,.78,.46,2.13,0xe47c32,[0,0,0],1)
  g.ellip(x,y+.16,z,.79,.4,2.14,white,[0,0,0],1)
  g.ellip(x,y+.31,z,.699,.28,1.87,0x73442c,[0,0,0],1)
  for(const s of [-1,0,1])g.box(x,y+.58,z+s*.84,1.28-Math.abs(s)*.11,.076,.28,wood)
  for(const d of [-1,1]){
    g.pole(V(x+d*.48,y+.67,z-1.25),V(x+d*.33,y+.72,z+1.46),.036,0xd8b177)
    g.box(x+d*.47,y+.69,z-1.08,.168,.04,.82,0xf0cb84)
    g.pole(V(x,y+.37,z+d*1.94),V(-8.56,.19,z+d*2.04),.013,white)
  }
  g.ring(V(x,y+.71,z),.217,.056,0xf65a2b,[Math.PI/2,0,0])
}
export function court(scene){
  const g=new Batch()
  boards(g,scene);net(g,scene)
  for(const sign of [-1,1]){
    seat(g,7.12,sign*3.4,1)
    endScreen(g,scene,sign)
  }
  chair(g,7.24,0)
  tender(g)
  const wave=flags(g,scene)
  for(const d of [-1,1]) {
    g.box(-7.33,.22,2.7*d,.4,.44,.52,blue)
    g.box(-7.33,.45,2.7*d,.46,.067,.58,white)
    for(let i=0;i<3;i++) g.ellip(-7.08+.14*i,.039,2.46*d+i*.12,.04,.04,.04,0xe0ff29)
    g.ring(V(-8.67,-.28,d*11.05),.29,.077,red,[0,Math.PI/2,0])
  }
  g.build(scene,true,true)
  return wave
}
