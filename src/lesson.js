import { fly, spread, COURT } from './flight.js'

const inches = fly({angle:11})
const high = fly({angle:12})
const heavy = fly({angle:12,spin:3000})
const netA = fly({angle:6,spin:3000})
const netB = fly({angle:5,spin:3000})
const cm = x=>Math.round(100*x)
const deep = shot=>cm(shot.end.z-COURT.end)
const clear = shot=>cm(shot.crossing.clearance)
const length = spread(inches,high).toFixed(2)

export const rounds=[
  {
    topic:'Angle', a:inches,b:high,
    ask:'Raise the shot 1°. How much farther?',
    lead:'11° → 12°', note:'Same speed and spin',
    options:['12 cm',length+' m','3.8 m'],answer:1,
    result:length+' m farther',
    why:'The bounce moves from '+(-deep(inches))+' cm inside the baseline to '+deep(high)+' cm out. The higher ball stays in the air longer.',
    tagA:'11°',tagB:'12°'
  },
  {
    topic:'Spin',a:high,b:heavy,
    ask:'Add topspin. Where does it land?',
    lead:'2,000 → 3,000 rpm',note:'Same angle and speed',
    options:['In the net','Still long','Inside'],answer:2,
    result:deep(heavy)*-1+' cm inside',
    why:'Topspin bends the flight down. At the same 12°, the ball lands '+spread(high,heavy).toFixed(2)+' m sooner.',
    tagA:'2,000 rpm',tagB:'3,000 rpm'
  },
  {
    topic:'Clearance',a:netA,b:netB,
    ask:'Lower this shot 1°. Will it clear?',
    lead:'6° → 5°',note:'Same speed and spin',
    options:['Hits the net','Just clears','Goes long'],answer:0,
    result:'Into the net',
    why:'At 6°, the ball clears by about '+clear(netA)+' cm. At 5°, the bottom of the ball is '+(-clear(netB))+' cm below the tape.',
    tagA:'6°',tagB:'5°'
  }
]
export const display = {
  spin: n=>n.toLocaleString('en-US')+' rpm',
  status: s=>s.call==='Net'?'Net':Math.abs(deep(s))+' cm '+(deep(s)>0?'out':'in'),
  flight: s=>s.end.t.toFixed(2)+' s'
}
export function paperSet() {
  const a=-deep(inches), b=deep(high), c=-deep(heavy), d=clear(netA), e=-clear(netB)
  const t0=Math.round(1000*inches.end.t), t1=Math.round(1000*high.end.t)
  const delta=heavy.c.spin-high.c.spin
  return {
    rows:[
      ['A',inches.c.angle+'°','2,000',t0, '\u2212'+a],
      ['B',high.c.angle+'°','2,000',t1, '+'+b],
      ['C',heavy.c.angle+'°','3,000',Math.round(1000*heavy.end.t),'\u2212'+c]
    ],
    questions:[
      ['How far inside the baseline did A land?',String(a),'cm','The negative sign means inside. The distance is '+a+' cm.'],
      ['From A to B, how many centimeters did the bounce move toward the back wall? Measure straight across the baseline.', String(a+b),'cm',a+' cm to the line + '+b+' cm beyond it = '+(a+b)+' cm.'],
      ['Write that same distance in meters.',((a+b)/100).toFixed(2),'m',(a+b)+' ÷ 100 = '+((a+b)/100).toFixed(2)+' m. The ball also moves sideways, so the diagonal is slightly longer.'],
      ['How many more milliseconds was B in the air than A?',String(t1-t0),'ms',t1+' \u2212 '+t0+' = '+(t1-t0)+' milliseconds.'],
      ['What was the percent increase in spin from B to C?',String(100*delta/high.c.spin),'%',delta+' extra turns per minute ÷ '+high.c.spin+' original turns per minute = '+(delta/high.c.spin)+' or '+(100*delta/high.c.spin)+'%.'],
      ['A different shot cleared the net by '+d+' cm. The next was '+e+' cm below the tape. How far down did the ball move at the net?',String(d+e),'cm',d+' cm above + '+e+' cm below = '+(d+e)+' cm down.']
    ]
  }
}
