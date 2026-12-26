import * as T from 'three'
import { V, clamp, smooth } from './kit.js'
import { fjord } from './fjord.js'
import { court } from './court.js'
import { hitter } from './hitter.js'
import { paths } from './paths.js'
import { profile } from './profile.js'

const DEG=Math.PI/180
const presets=['Pier','Baseline','Side','Above']
function viewOptions(name,aspect,focus){
  const narrow=clamp((1.36-aspect)/.86)
  const tall=clamp((.62-aspect)/.22)
  const add=Math.max(0,1.6-aspect)
  const target=[0,0,0]
  let base=[-46+35*narrow,27+6*narrow,39+add*2+tall*6,.10+.025*narrow,37+7*narrow,tall*-.043]
  if(name==='Baseline') base=[-4,12,22+narrow*10,.082+.04*narrow,42+12*narrow,0]
  if(name==='Side') base=[-87+38*narrow,14+12*narrow,35+add*20+tall*13,.057+.08*narrow,38+10*narrow,0]
  if(name==='Above') base=[-90+90*narrow,87,40+9*narrow+add*3,.088+.055*narrow,37+narrow*8,0]
  if(name==='Impact') {
    base=[-76+16*narrow,29+9*narrow,7.3+4*narrow,.028+.063*narrow,36+4*narrow,0]
    if(focus.net) base=[-74+14*narrow,13,8.35+4*narrow,.037+.056*narrow,36+7*narrow,0]
    target.splice(0,3,focus.x,focus.y,focus.z)
  }
  if(name==='Fan'){
    base=[-43+29*narrow,23+7*narrow,34+add*9+tall*10,.082+.042*narrow,37+9*narrow,tall*-.05]
    target[2]=.35
  }
  return [...base,...target]
}
export function createWorld(canvas,options) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  if(!gl)return profile(canvas,options)
  const scene=new T.Scene()
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false})
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  const camera=new T.PerspectiveCamera(37,1,.075,470)
  const light=new T.DirectionalLight(0xffecd1,2.42)
  light.position.set(21,22,12);light.castShadow=true
  Object.assign(light.shadow.camera,{left:-22,right:22,top:23,bottom:-23,near:.1,far:68})
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias=-.00023;light.shadow.normalBias=.022
  light.shadow.mapSize.set(2048,2048)
  scene.add(light,new T.HemisphereLight(0xe2f6ff,0xf1dacc,1.77))
  const inlet=fjord(scene,renderer)
  const wave=court(scene)
  const pose=hitter(scene)
  const trace=paths(scene)
  let w=1,h=1,aspect=1,focus={},shot,orig,prevPose,cam='Pier'
  let active,transition
  function resize(){
    w=canvas.clientWidth||1;h=canvas.clientHeight||1;aspect=w/h
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(2850000/(w*h))))
    renderer.setSize(w,h,false)
    active=viewOptions(cam,aspect,focus);transition=null
  }
  function jump(name,duration=.73) {
    const dest=viewOptions(name,aspect,focus)
    if(options.reduced()||duration<=0||!active){active=dest;transition=null}
    else{
      const origin=active.slice()
      origin[0]=dest[0]+((origin[0]-dest[0])%360+540)%360-180
      transition={origin,dest,start:options.now(),duration}
    }
    cam=name
    options.view(cam)
  }
  function frameCamera(t){
    if(transition){
      const {origin,dest,start,duration}=transition
      const f=smooth((t-start)/duration)
      active=origin.map((o,i)=>o+f*(dest[i]-o))
      if(f>=1)transition=null
    }
    const [angle,pitch,r,offset,fov,sx,x,y,z]=active
    const a=angle*DEG,e=pitch*DEG
    camera.position.set(x+r*Math.sin(a)*Math.cos(e),y+r*Math.sin(e),z-r*Math.cos(a)*Math.cos(e))
    camera.lookAt(V(x,y,z));camera.fov=fov
    camera.setViewOffset(w,h,sx*w,h*offset,w,h)
    camera.updateMatrixWorld()
  }
  function adjust(dx,dy,zoom=1) {
    transition=null
    active[0]+=dx;active[1]=clamp(active[1]+dy,6,88)
    active[2]=clamp(active[2]*zoom,cam==='Impact'?4:16,85)
    options.view('Free')
  }
  const points=new Map()
  let pinch
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    points.set(e.pointerId,V(e.clientX,e.clientY))
    if(points.size===2)pinch=[...points.values()][0].distanceTo([...points.values()][1])
  })
  canvas.addEventListener('pointermove',e=>{
    const prev=points.get(e.pointerId)
    if(!prev)return
    const next=V(e.clientX,e.clientY)
    points.set(e.pointerId,next)
    if(points.size===2){
      const [a,b]=points.values()
      const d=a.distanceTo(b)
      if(pinch>2&&d>2)adjust(0,0,pinch/d)
      pinch=d
    }else if(points.size===1)adjust((next.x-prev.x)*150/w,(next.y-prev.y)*90/h)
  })
  for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,e=>points.delete(e.pointerId))
  canvas.addEventListener('wheel',e=>{
    if(!e.ctrlKey){e.preventDefault();adjust(0,0,Math.exp(clamp(e.deltaY,-130,130)*.0014))}
  },{passive:false})
  canvas.addEventListener('dblclick',()=>jump(cam))
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();options.lost(true)})
  canvas.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;options.lost(false)})
  resize()
  function project(p){
    const v=V(p.x,p.y,p.z).project(camera)
    return {x:w*(1+v.x)/2,y:h*(1-v.y)/2,inside:v.z<=1&&v.z>=-1}
  }
  return {
    name:'3D',resize,jump,adjust,initFan:trace.initFan,
    cycle(){jump(presets[(presets.indexOf(cam)+1)%presets.length])},
    set(next,old){
      shot=next;orig=old
      trace.set(shot,orig)
      if(orig){
        const end=shot.end
        focus=shot.call==='Net'?{ ...shot.crossing,y:.87,net:true }:
          {x:(orig.end.x+end.x)/2,y:.19,z:(orig.end.z+end.z)/2,net:false}
      }
    },
    render(t,flight,mode,multi,poseTime){
      const clock=options.reduced()?1:t
      frameCamera(t)
      if(prevPose!==poseTime){
        pose(poseTime);prevPose=poseTime;renderer.shadowMap.needsUpdate=true
      }
      inlet(clock);wave(clock)
      const p=trace.draw(flight,clock,mode,multi)
      renderer.render(scene,camera)
      return {
        player:project({x:shot.c.x+.93,y:1.89,z:shot.c.z-.49}),
        end:project(shot.end),before:orig?project(shot.call==='Net'?orig.crossing:orig.end):null,
        ball:project(p)
      }
    }
  }
}
