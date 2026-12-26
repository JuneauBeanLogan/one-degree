// Metres, seconds, radians inside the solver. +Z goes toward the far baseline.
export const COURT = { end: 11.885, singles: 4.115, tram: 5.485, service: 6.40, post: 6.399 }
export const BALL = { radius: 0.0335, mass: 0.0577 }
export const STEP = 1 / 240
export const BASE = { angle: 11, kph: 112, spin: 2000, heading: -12, x: 2.42, y: 1.00, z: -11.6 }
export const netHeight = x => 0.914 + 0.156 * (Math.min(Math.abs(x), COURT.post) / COURT.post) ** 2
const rad = Math.PI / 180
const k = 0.5 * 1.205 * Math.PI * BALL.radius ** 2 / BALL.mass

// Speed-dependent drag and a saturating approximation for topspin lift.
// In still air the spin axis stays perpendicular to the vertical flight plane.
function forces(u, v, w, out) {
  const speed = Math.hypot(u, v)
  const spinRatio = w * BALL.radius / Math.max(0.1, speed)
  const drag = k * (0.51 + Math.min(0.09, 0.11 * spinRatio)) * speed
  const lift = k * (0.60 * spinRatio / (1 + 0.80 * spinRatio)) * speed
  out[0] = -drag*u + lift*v
  out[1] = -9.81 - drag*v - lift*u
}

// Fourth-order Runge–Kutta on horizontal and vertical velocities. Position
// uses the same four velocity samples. Evaluate the two event planes between ticks.
export function fly(config = {}, dt = STEP, stopAtNet = true) {
  const c = { ...BASE, ...config }
  if (!Object.values(c).every(Number.isFinite) || !(dt > 0 && dt <= 0.05) ||
      c.kph <= 0 || c.spin < 0 || c.y <= BALL.radius) throw new RangeError('Invalid launch')
  const speed = c.kph / 3.6
  const dx = Math.sin(c.heading * rad), dz = Math.cos(c.heading * rad)
  const point = (s,y,t) => ({ x:c.x+s*dx, y, z:c.z+s*dz, t, s })
  let u = speed*Math.cos(c.angle*rad), v = speed*Math.sin(c.angle*rad)
  let w = c.spin * Math.PI / 30, s = 0, y = c.y, t = 0, apex = y, crossing
  const path = [point(s,y,t)]
  const half = dt/2, decay = Math.exp(-0.08*half)
  const a = [0,0], b = [0,0], d = [0,0], e = [0,0]
  const netDist = -c.z / dz
  for (let i=1; i*dt<=6; i++) {
    forces(u,v,w,a)
    forces(u+a[0]*half,v+a[1]*half,w*decay,b)
    forces(u+b[0]*half,v+b[1]*half,w*decay,d)
    forces(u+d[0]*dt,v+d[1]*dt,w*decay*decay,e)
    const ds = (u + dt*(a[0]+b[0]+d[0])/6)*dt
    const dy = (v + dt*(a[1]+b[1]+d[1])/6)*dt
    const du = (a[0]+2*b[0]+2*d[0]+e[0])*dt/6
    const dv = (a[1]+2*b[1]+2*d[1]+e[1])*dt/6
    const fGround = y+dy <= BALL.radius ? (BALL.radius-y)/dy : Infinity
    let hit = false
    if (!crossing && s <= netDist && s+ds >= netDist) {
      const f = (netDist-s)/ds
      if (f <= fGround) {
        crossing = point(netDist, y+dy*f, t+dt*f)
        crossing.clearance = crossing.y - BALL.radius - netHeight(crossing.x)
        hit = stopAtNet && Math.abs(crossing.x) <= COURT.post && crossing.clearance <= 0
      }
    }
    const f = hit ? (netDist-s)/ds : Math.min(1,fGround)
    s += ds*f; y += dy*f; t += dt*f; u += du*f; v += dv*f; w *= decay*decay
    apex = Math.max(apex,y)
    const p = point(s, y, t)
    path.push(p)
    if (hit || fGround <= 1) {
      const margin = Math.min(COURT.end-p.z, COURT.singles-Math.abs(p.x), p.z)
      const call = hit ? 'Net' : p.z <= 0 ? 'Short' : p.z > COURT.end ? 'Long' :
        Math.abs(p.x) > COURT.singles ? 'Wide' : 'In'
      return { c, path, crossing, apex, end:p, call, margin, dt, dx, dz, u, v, w }
    }
  }
  throw new RangeError('No contact within the supported flight window')
}

export function onPath(shot,t) {
  if (t <= 0) return shot.path[0]
  if (t >= shot.end.t) return shot.end
  const i = Math.min(Math.floor(t/shot.dt),shot.path.length-2)
  const a = shot.path[i], b = shot.path[i+1], f = (t-a.t)/(b.t-a.t)
  return { x:a.x+f*(b.x-a.x), y:a.y+f*(b.y-a.y), z:a.z+f*(b.z-a.z), t, s:a.s+f*(b.s-a.s) }
}

export const spread = (first,last) => Math.hypot(last.end.x-first.end.x,last.end.z-first.end.z)
