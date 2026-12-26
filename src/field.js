import { BASE, BALL, COURT, STEP, fly, netHeight, onPath } from './flight.js'

export const SIZE=1001
export const elevation=i=>(400+i)/100
export const heading=j=>(j-800)/50
export const labels=['Net','In','Out']

// In still air, yaw rotates a trajectory without changing its speed or height.
// Reuse the flight in the vertical plane, then re-test the actual net and
// singles lines for each possible heading. Net height varies along the tape.
export function field() {
  const rays=Array.from({length:SIZE},(_,j)=>{
    const a=Math.PI*heading(j)/180
    const dx=Math.sin(a), dz=Math.cos(a)
    const s=-BASE.z/dz
    const x=BASE.x+dx*s
    return {dx,dz,s,x,clear:netHeight(x)+BALL.radius}
  })
  const counts={Net:0,In:0,Out:0}
  const calls=new Uint8Array(SIZE*SIZE)
  const curves=Array.from({length:SIZE},(_,i)=>fly({angle:elevation(i),heading:0},STEP,false))
  const stops=new Float32Array(SIZE*SIZE)
  for(let i=0;i<SIZE;i++){
    const {path,end}=curves[i]
    // Heading approaches zero then increases. Walk the lookup index with it.
    let k=1
    for(let j=0;j<SIZE;j++){
      const {dx,dz,s,clear}=rays[j]
      while(path[k].s<s)k++
      while(k>1&&path[k-1].s>s)k--
      const p=path[k-1],q=path[k],f=(s-p.s)/(q.s-p.s)
      const hits=p.y+f*(q.y-p.y)<=clear
      const inside=Math.abs(BASE.x+end.s*dx)<=COURT.singles && BASE.z+end.s*dz<=COURT.end
      const code=hits?0:inside?1:2
      calls[i*SIZE+j]=code
      stops[i*SIZE+j]=hits?p.t+(q.t-p.t)*f:end.t
      counts[labels[code]]++
    }
  }
  function position(i,j,t){
    const ray=rays[j],p=onPath(curves[i],Math.min(t,stops[i*SIZE+j]))
    return { x:BASE.x+ray.dx*p.s, y:p.y, z:BASE.z+ray.dz*p.s }
  }
  return {calls,stops,curves,rays,counts,position}
}
