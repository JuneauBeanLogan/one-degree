// A lightweight, orthographic diagram for devices without WebGL 2.
// It uses the same world coordinates, scoring, timeline and answer key.
import { COURT as C, onPath } from './flight.js'
import { field, SIZE } from './field.js'

const stop=(n,a,b)=>Math.max(a,Math.min(b,n))
const cameras=['Pier','Baseline','Side','Above']
export function profile(canvas,options) {
  const ctx=canvas.getContext('2d')
  let w,h,az,tilt,scale,cam,active,old,offset,grid,prev
  const ca={Pier:[-49,29],Side:[-90,10],Above:[-90,89],Baseline:[0,29],Impact:[-78,34],Fan:[-56,28]}
  function jump(name) {
    cam=name
    let [yaw,elevation]=ca[cam]
    offset={x:0,y:0,z:0}
    if(cam==='Impact'&&old) {
      const p=active.end,q=active.call==='Net'?old.crossing:old.end
      offset={x:(p.x+q.x)/2,y:(p.y+q.y)/2,z:(p.z+q.z)/2}
      scale=Math.min(w/4.5,h/4)
      if(active.call==='Net')elevation=12
    }else {
      if(w<h&&cam!=='Side'){
        yaw=cam==='Above'?0:-10
        elevation=cam==='Above'?89:39
      }
      const theta=Math.abs(yaw*Math.PI/180)
      scale=Math.min(w*.94/(Math.cos(theta)*15+Math.sin(theta)*30),
        h*.56/(Math.sin(elevation*Math.PI/180)*(Math.sin(theta)*14+Math.cos(theta)*30)+2))
    }
    az=yaw*Math.PI/180;tilt=elevation*Math.PI/180
    options.view(cam)
  }
  function resize() {
    w=canvas.clientWidth;h=canvas.clientHeight
    const d=Math.min(2,devicePixelRatio)
    canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0)
    jump(cam||'Pier')
  }
  resize()
  function adjust(dx,dy,zoom=1){
    az+=dx*.01745;tilt=stop(tilt+dy*.01745,.07,1.56)
    scale=stop(scale/zoom,Math.min(w,h)/55,Math.max(w,h)/3);options.view('Free')
  }
  canvas.addEventListener('pointerdown',e=>{prev=e;canvas.setPointerCapture(e.pointerId)})
  canvas.addEventListener('pointermove',e=>{
    if(prev&&prev.pointerId===e.pointerId){
      adjust((e.clientX-prev.clientX)*160/w,(e.clientY-prev.clientY)*100/h);prev=e
    }
  })
  canvas.addEventListener('lostpointercapture',()=>{prev=null})
  canvas.addEventListener('dblclick',()=>jump(cam))
  canvas.addEventListener('wheel',e=>{if(!e.ctrlKey){e.preventDefault();adjust(0,0,Math.exp(e.deltaY*.0014))}},{passive:false})
  function project(p){
    const x=p.x-offset.x,y=p.y-offset.y,z=p.z-offset.z
    return {x:w/2-scale*(x*Math.cos(az)+z*Math.sin(az)),
      y:h*.405-scale*(y*Math.cos(tilt)+(z*Math.cos(az)-x*Math.sin(az))*Math.sin(tilt)),inside:true}
  }
  function line(points,col,width=1,fill=false){
    ctx.beginPath()
    for(const p of points){const q=project(p);ctx.lineTo(q.x,q.y)}
    if(fill){ctx.closePath();ctx.fillStyle=col;ctx.fill()}
    else{ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()}
  }
  function spot(p,color,r=4,ring=false) {
    const q=project(p)
    ctx.beginPath();ctx.arc(q.x,q.y,r,0,2*Math.PI)
    if(ring){ctx.lineWidth=2;ctx.strokeStyle=color;ctx.stroke()}
    else{ctx.fillStyle=color;ctx.fill()}
  }
  const pos=(x,z,y=0)=>({x,y,z})
  function floor(){
    const grad=ctx.createLinearGradient(0,0,w,h)
    grad.addColorStop(0,'#164c53');grad.addColorStop(.55,'#267377');grad.addColorStop(1,'#1b5458')
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)
    for(let x=-24;x<=24;x+=2)line([pos(x,-29),pos(x,29)],'#d2eedd24')
    for(let z=-28;z<=28;z+=2)line([pos(-24,z),pos(24,z)],'#d2eedd24')
    for(const [x,z,c,depth] of [[7.52,15.2,'#11383c',-.54],[7.52,15.2,'#edb979',0],[7.24,14.92,'#bc5534',0],[C.tram,C.end,'#d06d3a',0]]){
      line([pos(-x,-z,depth),pos(x,-z,depth),pos(x,z,depth),pos(-x,z,depth)],c,0,true)
    }
    const chalk='#fff3d8'
    for(const d of [-1,1]){
      for(const x of [C.singles,C.tram])line([pos(x*d,-C.end),pos(x*d,C.end)],chalk,1.4)
      for(const [z,x] of [[C.end,C.tram],[C.service,C.singles]])line([pos(-x,z*d),pos(x,z*d)],chalk,1.4)
      line([pos(C.post*d,0),pos(C.post*d,0,1.12)],'#193238',4)
    }
    line([pos(0,-C.service),pos(0,C.service)],chalk,1.2)
    const tape=[pos(-C.post,0,1.07),pos(0,0,.914),pos(C.post,0,1.07)]
    line([pos(-C.post,0),...tape,pos(C.post,0)],'#0b223888',0,true)
    line(tape,chalk,2)
  }
  function trace(shot,t,ghost=false){
    const p=onPath(shot,t),col=ghost?'#fff7e7':'#e5ff53'
    const a=shot.path.filter((v,i)=>i%3===0&&v.t<t)
    if(ghost)ctx.setLineDash([7,7])
    line([...a,p],col,ghost?2.2:3)
    ctx.setLineDash([])
    if(t>=shot.end.t)spot(shot.end,col,11,true)
  }
  function cloud(t){
    const hues=['#ff9168','#cdff5a','#94e6ff']
    for(let i=0;i<SIZE;i+=20)for(let j=0;j<SIZE;j+=20){
      const k=i*SIZE+j,c=hues[grid.calls[k]]
      if(i%100===0&&j%100===0){
        const end=Math.min(t,grid.stops[k])
        line(Array.from({length:21},(_,n)=>grid.position(i,j,end*n/20)),c+'55',1)
      }
      spot(grid.position(i,j,t),c,1.1)
    }
  }
  return {
    name:'Diagram',resize,jump,adjust,
    initFan(){grid??=field();return grid.counts},
    cycle(){jump(cameras[(cameras.indexOf(cam)+1)%cameras.length])},
    set(next,ref){active=next;old=ref},
    render(now,t,mode,multi) {
      floor()
      if(multi>=0)cloud(multi)
      if(old)trace(old,old.end.t,true)
      trace(active,mode==='play'?t:active.end.t)
      const p=onPath(active,t)
      spot(p,'#fcfff1',8,true);spot(p,'#e2ff48',5)
      return {end:project(active.end),before:old?project(active.call==='Net'?old.crossing:old.end):null,
        player:project(active.c),ball:project(p)}
    }
  }
}
