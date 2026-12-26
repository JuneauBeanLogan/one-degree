import * as T from 'three'

export const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
export const rgb = c => new T.Color(c)
export const tau = Math.PI*2
export const clamp = (x,l=0,h=1) => Math.max(l,Math.min(x,h))
export function random(seed) {
  return () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
    return seed/4294967296
  }
}
export function smooth(t) { t=clamp(t); return t*t*(3-2*t) }
const unitBox = new T.BoxGeometry(1,1,1)
const solids = new Map()
const geometry = (key,f) => {
  if (!solids.has(key)) solids.set(key,f())
  return solids.get(key)
}
const m = new T.Matrix4(), n = new T.Matrix3(), q = new T.Quaternion(), a=V(), b=V(), up=V(0,1,0)
const tint = new T.Color()
const orient = rot => rot?.isQuaternion ? rot : q.setFromEuler(new T.Euler(...(rot||[0,0,0])))
// One indexed mesh per group of static props keeps the draw count independent
// of the number of planks, pines and court fittings in the scene.
export class Batch {
  pos=[]; normal=[]; color=[]; ids=[]
  tri(p1,p2,p3,color) {
    const i=this.pos.length/3
    a.subVectors(p2,p1); b.subVectors(p3,p1); a.cross(b).normalize()
    tint.set(color)
    for(const p of [p1,p2,p3]) {
      this.pos.push(p.x,p.y,p.z)
      this.normal.push(a.x,a.y,a.z)
      this.color.push(tint.r,tint.g,tint.b)
    }
    this.ids.push(i,i+1,i+2)
  }
  add(geom,pos,scale,color,rot) {
    const i=this.pos.length/3, {position,normal}=geom.attributes
    m.compose(pos,orient(rot),scale)
    n.getNormalMatrix(m)
    tint.set(color)
    for(let j=0;j<position.count;j++){
      a.fromBufferAttribute(position,j).applyMatrix4(m)
      b.fromBufferAttribute(normal,j).applyMatrix3(n)
      this.pos.push(a.x,a.y,a.z)
      this.normal.push(b.x,b.y,b.z)
      this.color.push(tint.r,tint.g,tint.b)
    }
    if (geom.index) for(const j of geom.index.array) this.ids.push(i+j)
    else for(let j=0;j<position.count;j++) this.ids.push(i+j)
  }
  box(x,y,z,l,h,w,color,rot){ this.add(unitBox,V(x,y,z),V(l,h,w),color,rot) }
  pole(p1,p2,r1,color,r2=r1,k=8) {
    const vec=p2.clone().sub(p1)
    const ratio = Math.round(1000*r2/r1)/1000
    this.add(geometry('pole'+k+'-'+ratio,()=>new T.CylinderGeometry(ratio,1,1,k)),
      p1.clone().lerp(p2,0.5), V(r1,vec.length(),r1),color,q.setFromUnitVectors(up,vec.normalize()))
  }
  ellip(x,y,z,l,h,w,color,rot,detail=0) {
    this.add(geometry('ico'+detail,()=>new T.IcosahedronGeometry(1,detail)),V(x,y,z),V(l,h,w),color,rot)
  }
  ring(p,r,t,color,rot,stretch=1,segments=24) {
    this.add(geometry('ring'+r+'-'+t+'-'+segments,()=>new T.TorusGeometry(r,t,5,segments)),p,V(1,stretch,1),color,rot)
  }
  build(parent,shadow=true,receive=shadow,mat=null) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normal,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
    g.setIndex(this.ids)
    const obj=new T.Mesh(g,mat || new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
    obj.castShadow=shadow; obj.receiveShadow=receive; parent.add(obj)
    this.pos=[];this.normal=[];this.color=[];this.ids=[]
    return obj
  }
}
export function texture(w,h,draw) {
  const el=document.createElement('canvas')
  el.width=w; el.height=h
  draw(el.getContext('2d'),w,h)
  const map=new T.CanvasTexture(el)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function panel(parent, map, w,h, pos,rot=[0,0,0], lit=true) {
  const Material=lit?T.MeshLambertMaterial:T.MeshBasicMaterial
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new Material({map,transparent:true,depthWrite:false,side:T.DoubleSide}))
  mesh.position.copy(pos);mesh.rotation.set(...rot);mesh.receiveShadow=lit
  parent.add(mesh)
  return mesh
}
