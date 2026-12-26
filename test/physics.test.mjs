import test from 'node:test'
import assert from 'node:assert/strict'
import { fly, onPath, netHeight, COURT, STEP, BALL, spread } from '../src/flight.js'
import { field, SIZE, labels, elevation, heading } from '../src/field.js'
import { rounds, paperSet } from '../src/lesson.js'

test('Court, ball and exact endpoints use SI units',()=>{
  assert.equal(COURT.end*2,23.77)
  assert.equal(COURT.singles*2,8.23)
  assert.equal(netHeight(0),.914)
  assert.equal(netHeight(COURT.post),1.07)
  const a=fly()
  assert.equal(a.path[0].y,1)
  assert.ok(Math.abs(a.end.y-BALL.radius)<1e-8)
  assert.ok(Math.abs(a.crossing.z)<1e-9)
  assert.equal(onPath(a,-4),a.path[0])
  assert.equal(onPath(a,a.end.t),a.end)
  assert.equal(onPath(a,a.end.t+.5),a.end)
  const t=a.end.t-1e-6
  const before=onPath(a,t)
  assert.ok(before.y>a.end.y&&before.y<a.end.y+.0001)
})
test('Step refinement changes neither the call nor the rounded questions',()=>{
  for(const {a,b} of rounds)for(const s of [a,b]){
    const ref=fly(s.c,STEP/4)
    assert.equal(ref.call,s.call)
    assert.ok(Math.abs(ref.end.z-s.end.z)<.001)
    assert.ok(Math.abs(ref.crossing.clearance-s.crossing.clearance)<.0001)
    assert.equal(Math.round(ref.end.t*1000),Math.round(s.end.t*1000))
  }
})
test('Three calls isolate a single changed variable',()=>{
  const expected=[['In','Long','angle'],['Long','In','spin'],['In','Net','angle']]
  rounds.forEach(({a,b},i)=>{
    const [first,second,variable]=expected[i]
    assert.equal(a.call,first)
    assert.equal(b.call,second)
    assert.deepEqual(Object.keys(a.c).filter(k=>a.c[k]!==b.c[k]),[variable])
  })
  const {a,b}=rounds[0]
  assert.equal(spread(a,b).toFixed(2),'1.13')
  assert.equal((b.end.z-a.end.z).toFixed(2),'1.11')
  assert.equal(rounds[2].b.end.t,rounds[2].b.crossing.t)
})
test('Lower trajectories clip the net, strong topspin brings the ball down, and near misses stay distinct',()=>{
  assert.equal(fly({angle:4}).call,'Net')
  assert.equal(fly({angle:11.08}).call,'In')
  assert.equal(fly({angle:11.09}).call,'Long')
  assert.equal(fly({angle:11,heading:-16}).call,'Wide')
  const plain=fly({spin:0}),heavy=fly({spin:3000})
  assert.ok(plain.end.s>heavy.end.s)
  assert.ok(heavy.apex<plain.apex)
  for(const config of [{kph:0},{spin:-1},{y:0},{angle:NaN}]){
    assert.throws(()=>fly(config),RangeError)
  }
  assert.throws(()=>fly({},-1),RangeError)
})
test('The answer key follows the printed rounded data',()=>{
  const {rows,questions}=paperSet()
  const values=questions.map(q=>Number(q[1]))
  const [a,b,c]=rows.map(r=>r.slice(2).map(x=>Number(String(x).replace(',','').replace('−','-'))))
  assert.deepEqual(values,[9,111,1.11,64,50,21])
  assert.deepEqual(values.slice(0,5),[-a[2],b[2]-a[2],(b[2]-a[2])/100,b[1]-a[1],100*(c[0]-b[0])/b[0]])
})
test('The million-shot field agrees with direct flights at interior points and near call changes',()=>{
  const grid=field()
  assert.equal(SIZE**2,1002001)
  assert.equal(grid.calls.length,SIZE**2)
  assert.equal(grid.stops.length,SIZE**2)
  const totals=[0,0,0]
  for(const c of grid.calls) totals[c]++
  assert.deepEqual(totals,[132313,552746,316942])
  assert.deepEqual(labels.map(label=>grid.counts[label]),totals)
  function compare(i,j){
    const s=fly({angle:elevation(i),heading:heading(j)})
    const index=i*SIZE+j
    assert.equal(labels[grid.calls[index]],['Long','Wide'].includes(s.call)?'Out':s.call)
    assert.ok(Math.abs(s.end.t-grid.stops[index])<1e-6)
    for(const t of [.3,.69,1.25]){
      const p=grid.position(i,j,t),q=onPath(s,t)
      assert.ok(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.00001)
    }
  }
  for(let j=0;j<SIZE;j+=25) {
    for(let i=0;i<SIZE;i+=50)compare(i,j)
    for(let i=1;i<SIZE;i++)if(grid.calls[i*SIZE+j]!==grid.calls[(i-1)*SIZE+j]){
      compare(i-1,j);compare(i,j)
    }
  }
})
