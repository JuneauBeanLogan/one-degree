import { paperSet, rounds, display } from './lesson.js'
import { COURT } from './flight.js'

const icons={
  sound:'<path d="M11 4 5.8 8.5H2v7h3.8L11 20zM15 8q3.7 4 0 8m3.4-11q7 7 0 14"/>',
  mute:'<path d="M11 4 5.8 8.5H2v7h3.8L11 20zM16 9l6 6m0-6-6 6"/>',
  camera:'<rect x="2" y="6.6" width="20" height="14" rx="2.5"/><path d="M7 6.6 9 3h6l2 3.6"/><circle cx="12" cy="13.4" r="3.7"/>',
  sheet:'<path d="M5 2h10l4 4v16H5zM14 2v5h5M8.5 11h7M8.5 15h7M8.5 19H12"/>',
  lab:'<path d="M2 19Q10 -9 22 10M2 19Q10 -1 22 15M2 19Q10 7 22 20"/>',
  help:'<circle cx="12" cy="12" r="9.3"/><path d="M9 9a3 3 0 1 1 5 2.35c-1 .85-2 1-2 2.7M12 17.6h.01"/>',
  arrow:'<path d="M3.5 12h16m-6-6 6 6-6 6"/>',
  back:'<path d="M20 12H4M10 6l-6 6 6 6"/>',
  replay:'<path d="M4.2 9.2a8.5 8.5 0 1 1 .7 7.4M3.6 3v6.7h6.7"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  check:'<path d="m4 12 5.4 5.5L20 6"/>',
  play:'<path d="m7 4 13 8-13 8Z" fill="currentColor"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  print:'<path d="M6 9V3h12v6m-12 9H3V9h18v9h-3M6 14h12v7H6zM17 11.5h1"/>',
  reset:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3.5"/>'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
const mark='<svg class="mark" aria-hidden="true" viewBox="0 0 48 42"><g transform="translate(1 0) skewX(-10)"><circle cx="27" cy="21" r="19.5" fill="currentColor"/><g fill="none" stroke="#143238" stroke-width="2.6"><path d="M8 20C18 23 27 10 23 2M46 20C36 18 26 30 30 41"/></g></g></svg>'
const btn=(key,symbol,label,extra='')=>'<button class="round" id="'+key+'" data-act="'+key+'" aria-label="'+label+'" title="'+label+'" '+extra+'>'+icon(symbol)+'</button>'
export function shell(){
  return `<header>
    <div class="wordmark">`+mark+`<span>ONE DEGREE</span></div>
    <nav aria-label="Game tools">
      <button id="lab" class="pill" data-act="lab">`+icon('lab')+`<span>1M shots</span></button>
      `+btn('camera','camera','Change camera (C)')+btn('sound','mute','Turn on sound (M)','aria-pressed="false"')+btn('sheet','sheet','Paper practice and answer key')+btn('help','help','How to play')+`
    </nav>
  </header>
  <div id="labels" aria-hidden="true"><div id="origin" class="tag"></div><div id="reference" class="tag"></div><div id="landing" class="tag selected"></div></div>
  <div id="note" role="status"></div>
  <div id="bottom"></div>
  <div id="announce" class="sr" aria-live="polite"></div>
  <dialog id="helpDialog" aria-labelledby="helpTitle">
    <div class="sheetTop"><span>Extra Set &nbsp; / &nbsp; Field notes</span>`+btn('closeHelp','close','Close instructions')+`</div>
    <h2 id="helpTitle">Call the shot</h2>
    <p>Watch the yellow path. Predict what happens when one thing changes. Pick an answer to launch the ball. The white dashes show the old shot.</p>
    <p>In <b>1M shots</b>, adjust the launch angle and aim. Drag the time slider to freeze the flight. Land the yellow ball within 1 cm of the baseline. Use the paper icon for six problems and a printable key.</p>
    <h3>Move around the court</h3>
    <p>Drag to orbit, pinch or scroll to zoom, and double-tap to reset. Use the camera button to switch views.</p>
    <p class="keys"><b>1 / 2 / 3</b> Predict &nbsp; · &nbsp; <b>R</b> Replay &nbsp; · &nbsp; <b>C</b> Camera &nbsp; · &nbsp; <b>M</b> Sound &nbsp; · &nbsp; <b>L</b> Lab &nbsp; · &nbsp; <b>Esc</b> Back</p>
    <details><summary>How can this fit a million shots?</summary>
    <p>We pair 1,001 launch angles with 1,001 directions. In still air, turning a shot sideways rotates the flight without changing its height. We reuse each flight and check the net and court separately for all 1,002,001 combinations. The display samples 2,601 of them to keep the court visible. The percentage describes this grid of shots, not a player’s odds.</p>
    <p>A virtual forehand travels at 112 km/h in still air. The model updates gravity, drag and the downward force from topspin 240 times each second. “rpm” means turns per minute. Net clearance is measured under the ball. Calls use the center of the bounce against the outside edge of the line.</p>
    <p>The ball and trails are enlarged for visibility. The net is an approximation, and the replay stops at first contact. These are simulated distances, rounded for practice. A real court and ball will vary.</p></details>
    <div class="actions"><button data-act="sheet" class="deep">`+icon('sheet')+`Six paper problems</button>
    <button data-act="closeHelp" class="pale">Back to court</button></div>
  </dialog>
  <dialog id="paper" aria-labelledby="paperTitle"></dialog>`
}
function progress(index,picks){
  const steps=rounds.map((r,i)=>'<i class="'+(i===index?'current':i<index?picks[i]===r.answer?'hit':'miss':'')+'"></i>').join('')
  return '<span class="steps">'+steps+'</span>Shot 0'+(index+1)+' / 03'
}
export function predict(index,picks,playing) {
  const q=rounds[index]
  return `<div class="prompt">
  <div class="copy"><div class="eyebrow">`+progress(index,picks)+`<span class="divide"></span>`+q.topic+`</div>
    <h1>`+q.ask+`</h1>
    <p>`+q.lead+` <span class="dot">·</span> `+q.note+`</p></div>
  <div class="choices" role="group" aria-label="Your prediction">`+
    q.options.map((o,i)=>'<button class="choice '+(playing&&picks[index]===i?'picked':'')+'" data-act="choose" data-index="'+i+'" '+(playing?'disabled':'')+'><span class="key">'+(i+1)+'</span>'+o+'</button>').join('')+`</div>
  </div>`+foot(playing?'Watch the yellow ball':'Drag to rotate')
}
const foot=tip=>'<footer><span class="sig">EXTRA SET<span class="slash">/</span>ALASKA</span><span>'+tip+'</span></footer>'
export function result(index,picks) {
  const q=rounds[index],correct=q.answer===picks[index]
  return `<div class="prompt">
    <div class="copy"><div class="eyebrow">`+progress(index,picks)+`<span class="divide"></span>`+
    (correct?icon('check')+' Correct':'You picked '+q.options[picks[index]])+`</div>
    <h1>`+q.result+`</h1><p>`+q.why+`</p></div>
    <div class="actions"><button class="glass" data-act="replay">`+icon('replay')+`Replay</button>
    <button class="go" data-act="next">`+(index<2?'Next shot':'See score')+icon('arrow')+`</button></div></div>`+foot('White dashes show the first shot')
}
export function finished(picks){
  const score=picks.filter((v,i)=>v===rounds[i].answer).length
  return `<div class="prompt">
    <div class="copy"><div class="eyebrow">Your predictions</div><h1>`+score+` out of 3 correct</h1>
    <p>Try landing a ball within 1 cm of the baseline, or take the shots to paper.</p></div>
    <div class="actions summary"><button class="glass" data-act="again">`+icon('replay')+`Restart</button>
    <button class="glass" data-act="sheet">`+icon('sheet')+`Practice</button>
    <button class="go" data-act="lab">1M shots`+icon('arrow')+`</button></div></div>`+foot('Six paper problems and a key')
}
export function labView(counts) {
  const fmt=n=>n.toLocaleString('en-US')
  return `<div class="labPanel">
    <div class="stats">
      <div class="eyebrow">1,002,001 shots <span class="divide"></span> `+(counts.In/1002001*100).toFixed(1)+`% in</div>
      <h1 id="labCall"></h1>
      <div class="legend"><span>`+fmt(counts.Net)+` net</span><span>`+fmt(counts.In)+` in</span><span>`+fmt(counts.Out)+` out</span></div>
    </div>
    <div class="sliders">
      `+slider('angle','Angle',400,1400,1100,'degrees')+slider('aim','Aim',0,1000,200,'bearing')+`
      <label for="time">Time</label>
      <input type="range" id="time" min="0" max="1250" step="1" value="0" aria-label="Flight time in milliseconds"><output id="seconds" for="time"></output>
    </div>
    <button id="playFan" class="go" data-act="playFan">`+icon('pause')+`Pause</button>
  </div>`+foot('Land within 1 cm of the baseline')
}
function slider(id,name,min,max,value,out){
  const control=(index,glyph,label)=>'<button class="nudge" data-act="nudge" data-index="'+index+'" aria-label="'+label+' '+name.toLowerCase()+'">'+glyph+'</button>'
  const i=id==='angle'?1:2
  return '<label for="'+id+'">'+name+'</label><div class="rail">'+control(-i,'−','Decrease')+
    '<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="1" value="'+value+'">'+
    control(i,'+','Increase')+'</div><output id="'+out+'" for="'+id+'"></output>'
}
export function labStatus(shot){
  const margin=100*(COURT.end-shot.end.z)
  if(shot.call==='Net')return 'Into the net'
  if(shot.call==='Wide')return 'Wide by '+((Math.abs(shot.end.x)-COURT.singles)*100).toFixed(1)+' cm'
  const cm=Math.abs(margin).toFixed(1)
  return margin>=0?(margin<=1?'Bullseye · '+cm+' cm':cm+' cm inside'):cm+' cm long'
}
export function pinText(shot,tag) {
  return '<b>'+tag+'</b><span>'+display.status(shot)+'</span>'
}
export function worksheet(){
  const {rows,questions}=paperSet()
  return `<article>
    <div class="sheetTop"><span>Extra Set &nbsp; / &nbsp; One Degree</span>`+btn('closePaper','close','Close practice')+`</div>
    <h2 id="paperTitle">One degree, six problems</h2>
    <p>Work on paper first. Use the rounded numbers below. A minus sign means the bounce landed inside the baseline. A plus sign means it went out.</p>
    <table><thead><tr><th>Shot</th><th>Angle</th><th>Spin<br>(rpm)</th><th>Time<br>(ms)</th><th>From line<br>(cm)</th></tr></thead>
    <tbody>`+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+`</tbody></table>
    <div class="paperHint">Measure straight across the baseline, even when the ball travels diagonally. All three shots start at 112 km/h.</div>
    <form id="answers" autocomplete="off">
    <ol>`+questions.map(([question,_,unit],i)=>
      `<li><label for="q`+i+`">`+question+`</label><div class="answer"><input type="text" inputmode="decimal" maxlength="12" id="q`+i+`" aria-describedby="feedback`+i+`"> `+unit+`</div><div class="feedback" id="feedback`+i+`"></div></li>`
    ).join('')+`</ol>
    <div class="actions"><button type="submit" class="deep">`+icon('check')+`Check answers</button><button type="button" class="pale" data-act="print">`+icon('print')+`Print with key</button></div>
    <p role="status" id="checked">Answers stay here until you reload. No names or scores are saved.</p>
    </form>
    </article>
    <details id="solutions"><summary>Show answer key</summary><article>
      <div class="sheetTop">Extra Set &nbsp; / &nbsp; One Degree</div>
      <h2>Answer key</h2>
      <ol>`+questions.map(([q,v,u,work])=>'<li><strong>'+v+' '+u+'</strong><p>'+work+'</p></li>').join('')+`</ol>
      <p>Ask why the first two marks are 1.13 m apart along the shot but 1.11 m apart across the baseline. The ball moves sideways too.</p>
    </article></details>
    <p class="more">Keep practicing with <a href="https://extraset.fun/grade/6/lesson/l23" rel="noreferrer" target="_blank">positive and negative numbers on Extra Set ↗</a></p><div class="actions"><button data-act="closePaper" class="deep">Back to court</button></div>`
}
export function wirePaper(){
  const tries=Array(6).fill(0)
  const {questions}=paperSet()
  const form=document.getElementById('answers')
  form.addEventListener('input',e=>{
    const input=e.target
    input.removeAttribute('aria-invalid')
    document.getElementById('feedback'+input.id.slice(1)).textContent=''
    document.getElementById('checked').textContent='Check when you’re ready.'
  })
  form.addEventListener('submit',e=>{
    e.preventDefault()
    let n=0,answered=0
    questions.forEach(([q,v,u,work],i)=>{
      const input=document.getElementById('q'+i),out=document.getElementById('feedback'+i)
      const value=input.value.trim().replace(',','.')
      if(value===''){out.textContent='';return}
      answered++
      const correct=/^(\d+\.?\d*|\.\d+)$/.test(value)&&Number(value)===Number(v)
      input.setAttribute('aria-invalid',String(!correct))
      if(correct)n++
      else tries[i]++
      out.textContent=correct?'Correct':tries[i]>=3?work:'Try again. Check the units and the signs.'
      out.classList.toggle('good',correct)
    })
    document.getElementById('checked').textContent=answered?n+' of '+answered+' answered correctly. '+(answered<6?(6-answered)+' left to try.':''):'Enter an answer first.'
  })
}
