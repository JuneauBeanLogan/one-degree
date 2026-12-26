import * as T from 'three'
import { V, Batch, smooth, clamp, tau, texture, panel } from './kit.js'
import { BASE } from './flight.js'

const skin=0xc3764f, dark=0x15273b, blue=0x176284, stripe=0xcff841, white=0xfffcec, sole=0xf8572b
const down=V(0,-1,0)
const child=parent=>{const g=new T.Group();parent.add(g);return g}

// These are measured in metres from the wrist. The string bed is at +0.51.
function racket(parent) {
  const g=new Batch()
  g.pole(V(-.036,0,0),V(.18,0,0),.019,white)
  for(let i=0;i<9;i++)g.pole(V(i*.02,0,0),V(i*.02+.003,0,0),.020,0x90a3af)
  g.pole(V(-.048,0,0),V(-.028,0,0),.024,dark)
  for(const d of [-1,1]){
    g.pole(V(.16,0,0),V(.37,d*.087,0),.011,dark,.014)
    g.pole(V(.29,d*.056,0),V(.37,d*.087,0),.012,stripe)
  }
  const w=.135,h=.173,x=.51
  for(let i=0;i<36;i++){
    const edge=j=>V(x+h*Math.sin(j*tau/36),w*Math.cos(j*tau/36),0)
    g.pole(edge(i),edge(i+1),.014,(i%18)<6?stripe:dark,.014,6)
  }
  for(let i=-8;i<=8;i++) {
    const f=i/9, b=Math.sqrt(1-f*f)
    g.pole(V(x+h*f,-w*b,0),V(x+h*f,w*b,0),.0017,white,undefined,3)
    g.pole(V(x-h*b,w*f,0),V(x+h*b,w*f,0),.0017,white,undefined,3)
  }
  g.build(parent,true)
}
function head(parent){
  const g=new Batch()
  g.ellip(0,.09,.013,.119,.151,.122,skin,[.07,0,0],1)
  g.ellip(0,.125,-.035,.134,.157,.113,0x472e29,undefined,1)
  g.ellip(0,.084,.135,.022,.026,.025,skin)
  for(const d of [-1,1]){
    g.ellip(.113*d,.092,.004,.019,.034,.023,skin)
    g.ellip(.045*d,.111,.127,.012,.008,.005,dark)
  }
  g.ellip(0,.208,0,.156,.102,.16,white,undefined,1)
  g.pole(V(0,.148,0),V(0,.193,0),.152,white,.153,16)
  g.ellip(0,.159,.148,.158,.016,.123,white,[.092,0,0],1)
  g.box(0,.21,.154,.062,.019,.01,blue)
  g.ellip(0,.307,0,.021,.012,.021,blue)
  g.build(parent,true)
}
function torso(parent) {
  const g=new Batch()
  g.pole(V(0,.47,0),V(0,.634,0),.088,skin,.082)
  g.ellip(0,.125,0,.205,.188,.162,blue,undefined,1)
  g.ellip(0,.344,0,.281,.262,.184,blue,undefined,1)
  g.ellip(0,.547,0,.145,.054,.129,white,undefined,1)
  g.ellip(0,.392,-.004,.274,.043,.183,stripe,undefined,1)
  for(const d of [-1,1])g.ellip(.239*d,.422,0,.118,.125,.149,blue,undefined,1)
  g.build(parent,true)
  const print=texture(128,128,c=>{
    c.fillStyle='#ffffeb';c.font='italic 800 120px Sport,sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillText('1',64,57)
  })
  panel(parent,print,.19,.17,V(0,.285,-.18),[0,Math.PI,0])
}
function joint(a,b,r,bend) {
  // Two rigid links. Pick the solution whose elbow or knee points into the bend plane.
  const dist=Math.max(.001,a.distanceTo(b))
  const v=b.clone().sub(a).normalize()
  const normal=bend.clone().addScaledVector(v,-bend.dot(v)).normalize()
  return a.clone().lerp(b,.5).addScaledVector(normal,Math.sqrt(Math.max(.0002,r*r-dist*dist/4)))
}
function link(parent,style) {
  const rig=child(parent), g=new Batch()
  style(g);g.build(rig,true)
  return (a,b)=>{
    const v=b.clone().sub(a)
    rig.position.copy(a);rig.scale.y=v.length()
    rig.quaternion.setFromUnitVectors(down,v.normalize())
  }
}
function arm(parent) {
  const upper=link(parent,g=>{
    g.pole(V(),V(0,-1,0),.079,skin,.063)
    g.pole(V(),V(0,-.53,0),.115,blue,.10)
    g.pole(V(0,-.5,0),V(0,-.59,0),.103,stripe,.102)
    g.ellip(0,-1,0,.067,.17,.067,skin)
  })
  const lower=link(parent,g=>{
    g.pole(V(),V(0,-1,0),.066,skin,.043)
    g.pole(V(0,-.61,0),V(0,-.83,0),.061,white,.059)
    g.ellip(0,-1.036,0,.058,.198,.061,skin,undefined,1)
  })
  return (shoulder,wrist,d)=>{
    const elbow=joint(shoulder,wrist,.351,V(d*.45,-1,-.46))
    upper(shoulder,elbow);lower(elbow,wrist)
  }
}
function leg(parent,foot,side) {
  const thigh=link(parent,g=>{
    g.pole(V(),V(0,-1,0),.122,skin,.082)
    g.pole(V(),V(0,-.644,0),.146,dark,.138)
    g.pole(V(0,-.629,0),V(0,-.67,0),.139,blue,.14)
    g.ellip(0,-.999,0,.089,.187,.084,skin)
  })
  const shin=link(parent,g=>{
    g.pole(V(),V(0,-1,0),.082,skin,.051)
    g.pole(V(0,-.56,0),V(0,-1.05,0),.074,white,.061)
    g.pole(V(0,-.63,0),V(0,-.68,0),.075,blue,.072)
  })
  const shoe=child(parent)
  const g=new Batch()
  g.ellip(0,.086,.063,.093,.078,.181,white,undefined,1)
  g.ellip(0,.041,.066,.099,.038,.189,sole,undefined,1)
  g.box(0,.114,-.073,.124,.07,.036,blue)
  for(const d of [-1,1])g.box(.079*d,.094,.066,.009,.023,.084,blue,[.48,0,0])
  g.build(shoe,true)
  shoe.position.set(foot.x,0,foot.z);shoe.rotation.y=side===1?-.16:-1.12
  return hip=>{
    const knee=joint(hip,foot,.46,V(.33*side,.01,1))
    thigh(hip,knee);shin(knee,foot)
  }
}
export function hitter(scene) {
  const player=child(scene), body=child(player), cap=child(body), bat=child(player)
  player.position.set(BASE.x+.935,0,BASE.z-.49)
  torso(body);head(cap);racket(bat)
  cap.position.set(0,.612,.021)
  const hips=child(player)
  const shorts=new Batch()
  shorts.ellip(0,0,0,.239,.161,.171,dark,undefined,1)
  shorts.pole(V(0,.042,0),V(0,.085,0),.203,white)
  shorts.build(hips,true)
  const right=arm(player),left=arm(player)
  const back=leg(player,V(-.34,.109,-.31),-1)
  const front=leg(player,V(.308,.109,.361),1)
  const shade=new T.Mesh(new T.PlaneGeometry(1.55,1.16),new T.MeshBasicMaterial({
    map:texture(128,128,c=>{const f=c.createRadialGradient(64,64,0,64,64,64)
      f.addColorStop(0,'rgba(38,16,12,.34)');f.addColorStop(1,'rgba(48,18,18,0)')
      c.fillStyle=f;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false}))
  shade.rotation.x=-Math.PI/2;shade.position.y=.013;player.add(shade)
  // The contact keyframe is shared with the centre of the simulated ball.
  return function pose(time) {
    const load=smooth(-time/.34),follow=smooth(time/.39)
    const yaw=-.24-.93*load+1.15*follow
    const pos=V(-load*.092+.055*follow,.863-.063*load+.057*follow,.023+.075*follow-.08*load)
    body.position.copy(pos);hips.position.copy(pos);hips.rotation.y=yaw*.44
    body.rotation.set(.126,yaw,.057-.13*follow,'YXZ')
    cap.rotation.y=-.40-yaw*.77+load*.12;cap.rotation.x=.088-.19*follow
    const at=(p,obj)=>p.applyQuaternion(obj.quaternion).add(obj.position)
    back(at(V(-.118,-.028,0),hips));front(at(V(.118,-.028,0),hips))
    const axis=V(-.989,.123,.08).normalize()
    const hand=V(-.935,1,.49).addScaledVector(axis,-.51)
    hand.lerp(V(-.7,1.10,-.31),load).lerp(V(.153,1.54,.463),follow)
    axis.lerp(V(-.17,.53,-.832),load).lerp(V(.804,.525,-.264),follow).normalize()
    bat.position.copy(hand)
    const normal=V(0,-.10,1).addScaledVector(axis,-V(0,-.1,1).dot(axis)).normalize()
    const vertical=normal.clone().cross(axis).normalize()
    bat.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(axis,vertical,normal))
    right(at(V(-.233,.435,0),body),hand,-1)
    left(at(V(.233,.435,0),body),V(.529-.70*load+.103*follow,1.21+load*.23-.20*follow,.47-.26*follow),1)
  }
}
