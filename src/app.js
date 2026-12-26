import { createWorld } from './world.js'
import { heading } from './field.js'
import { fly } from './flight.js'
import { rounds, display } from './lesson.js'
import { makeSound } from './sound.js'
import { shell, icon, predict, result, finished, labView, labStatus, pinText, worksheet, wirePaper } from './ui.js'

const el=id=>document.getElementById(id)
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp=(n,l=0,h=1)=>Math.min(h,Math.max(n,l))
const openDialog=()=>document.querySelector('dialog[open]')
const sound=makeSound()
let audio=false, paused=false, lost=false, time=0, lastFrame, dirty=true
let world, view='Pier', stage='predict', index=0, picks=[], start=0, saved
let active=rounds[0].a, review=false, sounded=false, landed=false
let angle=1100,aim=200, fanTime=0, rolling=false, counts
let messageUntil=0
const tell=s=>{el('announce').textContent=s}
function note(s,d=1.4) {
  el('note').textContent=s;el('note').classList.add('show')
  messageUntil=time+d
}
function setScreen(html) {
  el('bottom').innerHTML=html
}
function labels(origin='',landing='',ref=''){
  el('origin').innerHTML=origin
  el('landing').innerHTML=landing
  el('reference').innerHTML=ref
  for(const name of ['origin','landing','reference'])el(name).style.display='none'
}
const launchText=s=>'<b>'+s.c.angle+'°</b><span>'+s.c.kph+' km/h</span>'
function prepare(i,instant=false){
  stage='predict';index=i;start=time
  const q=rounds[i]
  active=q.a;world.set(active)
  if(!instant)world.jump('Pier')
  labels(launchText(active),'<b>'+display.status(active)+'</b>')
  setScreen(predict(i,picks,false))
  tell(q.ask+' '+q.lead+'. '+q.note+'.')
}
function choose(choice){
  if(stage!=='predict')return
  picks[index]=choice
  play()
}
function play(){
  stage='play';start=time
  const q=rounds[index]
  active=q.b;world.set(active,q.a)
  world.jump('Pier',.35);labels()
  review=sounded=landed=false
  setScreen(predict(index,picks,true))
  if(reduced())showResult()
}
function showResult(){
  stage='result';start=time
  const q=rounds[index]
  active=q.b;world.set(active,q.a)
  world.jump('Impact',reduced()?0:.45)
  if(index===2) labels('','<b>5° · Net</b>','<b>6° · Clear</b>')
  else labels('',pinText(q.b,q.tagB),pinText(q.a,q.tagA))
  setScreen(result(index,picks))
  tell((q.answer===picks[index]?'Correct. ':'')+q.result+'. '+q.why)
}
function complete(){
  stage='finish';start=time
  world.jump('Pier')
  active=rounds[0].a;world.set(active);labels()
  setScreen(finished(picks));tell(el('bottom').innerText)
}
function toggleSound(){
  audio=!audio&&sound.init()
  el('sound').innerHTML=icon(audio?'sound':'mute')
  const label='Turn '+(audio?'off':'on')+' sound (M)'
  el('sound').setAttribute('aria-label',label);el('sound').title=label
  el('sound').setAttribute('aria-pressed',String(audio))
  if(audio)sound.strike(false,true)
  note(audio?'Sound on':'Sound off')
}
function updateAngle(){
  active=fly({angle:angle/100,heading:heading(aim)})
  el('aim').value=aim;el('aim').style.setProperty('--pos',aim/10+'%')
  el('bearing').value=heading(aim).toFixed(2).replace('-','−')+'°'
  el('aim').setAttribute('aria-valuetext',el('bearing').value)
  world.set(active)
  el('labCall').textContent=labStatus(active)
  el('angle').value=String(angle)
  el('angle').style.setProperty('--pos',((angle-400)/10)+'%')
  el('degrees').value=(angle/100).toFixed(2)+'°'
  el('angle').setAttribute('aria-valuetext',el('degrees').value)
  labels('', '<b>'+el('degrees').value+'</b>')
}
function updateTime(){
  const ms=Math.round(fanTime*1000)
  el('time').value=ms
  el('time').style.setProperty('--pos',(ms/12.5)+'%')
  el('seconds').value=fanTime.toFixed(3)+' s'
}
function setRolling(v){
  rolling=v
  const repeat=fanTime>=1.25
  el('playFan').innerHTML=icon(v?'pause':repeat?'replay':'play')+(v?'Pause':repeat?'Replay':'Play')
}
function switchLab(){
  if(stage==='lab'){
    el('lab').innerHTML=icon('lab')+'<span>1M shots</span>'
    el('lab').setAttribute('aria-label','Explore 1M shots')
    const was=saved
    if(was==='result')showResult()
    else if(was==='finish')complete()
    else prepare(index)
    return
  }
  saved=stage==='play'?'result':stage
  stage='lab';start=time
  el('lab').innerHTML=icon('back')+'<span>Back to game</span>'
  el('lab').setAttribute('aria-label','Back to game')
  world.jump('Fan',.8)
  if(!counts)counts=world.initFan()
  setScreen(labView(counts))
  fanTime=reduced()?1.25:0
  updateAngle();updateTime();setRolling(!reduced())
  el('aim').addEventListener('input',e=>{aim=Number(e.target.value);updateAngle()})
  el('angle').addEventListener('input',e=>{
    angle=Number(e.target.value);updateAngle()
    if(!rolling&&fanTime===0){fanTime=1.25;updateTime();setRolling(false)}
  })
  el('time').addEventListener('input',e=>{
    fanTime=Number(e.target.value)/1000
    setRolling(false);updateTime()
  })
  tell('1,002,001 shots. Move the angle to land within one centimeter of the baseline.')
}
function showDialog(id) {
  openDialog()?.close()
  const dlg=el(id)
  dlg.showModal();dlg.scrollTop=0;paused=true
  dlg.addEventListener('close',()=>{paused=!!openDialog()},{once:true})
}
let needClose=false,printFromPage=false
addEventListener('beforeprint',()=>{
  if(!el('paper').open){showDialog('paper');printFromPage=true}
  needClose=!el('solutions').open
  el('solutions').open=true
})
addEventListener('afterprint',()=>{
  if(needClose)el('solutions').open=false
  if(printFromPage)el('paper').close()
  printFromPage=false
})
function act(name,value) {
  if (audio&&['choose','replay','playFan'].includes(name))sound.init()
  switch(name) {
    case 'sound':toggleSound();break
    case 'help':showDialog('helpDialog');break
    case 'sheet':showDialog('paper');break
    case 'print':window.print();break
    case 'closeHelp':case 'closePaper':openDialog()?.close();break
    case 'camera':world.cycle();note(view+' view');break
    case 'lab':switchLab();break
    case 'choose':choose(value);break
    case 'replay':if(stage==='result')play();break
    case 'next':if(index===2)complete();else prepare(index+1);break
    case 'again':picks=[];prepare(0);break
    case 'nudge':
      if(Math.abs(value)===1)angle=clamp(angle+Math.sign(value),400,1400)
      else aim=clamp(aim+Math.sign(value),0,1000)
      updateAngle();break
    case 'playFan':
      if(fanTime>=1.25){fanTime=0;updateTime()}
      setRolling(!rolling);break
  }
}
function bind(){
  for(const event of ['pointerdown','pointermove','wheel','input','click','keydown','dblclick']) {
    document.addEventListener(event,()=>{dirty=true},{capture:true,passive:true})
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{dirty=true})
  document.addEventListener('click',e=>{
    const button=e.target.closest('button[data-act]')
    if(button&&!button.disabled)act(button.dataset.act,Number(button.dataset.index))
    if(e.target.matches('dialog')){
      const r=e.target.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
    }
  })
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||openDialog())return
    const k=e.key.toLowerCase()
    if(k==='escape'&&stage==='lab'){act('lab');return}
    if(e.target.tagName==='INPUT')return
    if(e.repeat&&!k.startsWith('arrow'))return
    if(['1','2','3'].includes(k))act('choose',Number(k)-1)
    else if(k==='c')act('camera')
    else if(k==='l')act('lab')
    else if(k==='m')act('sound')
    else if(k==='r'&&stage==='result')act('replay')
    else if(k.startsWith('arrow')){
      e.preventDefault()
      world.adjust(({arrowleft:-4,arrowright:4})[k]||0,({arrowup:3,arrowdown:-3})[k]||0)
    }else if((k===' '||k==='enter')&&e.target.tagName!=='BUTTON'){
      e.preventDefault()
      if(stage==='result')act('next')
      else if(stage==='lab')act('playFan')
      else if(stage==='finish')act('again')
    }
  })
  window.addEventListener('resize',()=>{world.resize();dirty=true})
  document.addEventListener('visibilitychange',()=>{lastFrame=undefined;dirty=true})
}
function pin(id,pt,stem,allow=true,offset=0) {
  const label=el(id)
  if(!label.childNodes.length||!pt?.inside||!allow||pt.y-stem<64||pt.y>innerHeight*.78){
    label.style.display='none'
    return
  }
  label.style.display='flex'
  const x=Math.round(pt.x),y=Math.round(pt.y)
  label.style.left=x+'px';label.style.top=y+'px'
  label.style.setProperty('--stem',Math.round(stem)+'px')
  const shift=clamp(x+offset,label.offsetWidth/2+8,innerWidth-label.offsetWidth/2-8)-x
  label.style.marginLeft=shift+'px'
  label.style.setProperty('--lean',Math.atan(-shift/stem)+'rad')
  if(x<0||x>innerWidth)label.style.display='none'
}
function draw(dt) {
  const elapsed=time-start
  let f=active.end.t,pose=.38,mode='rest',many=-1
  if(time>messageUntil)el('note').classList.remove('show')
  if(stage==='play'){
    f=(elapsed-.47)*.49
    pose=clamp(f,-.34,.39)
    mode='play'
    if(!sounded&&f>=0){sounded=true;if(audio)sound.strike()}
    if(!review&&f>=active.end.t*.58){
      review=true
      world.jump('Impact',Math.max(.66,active.end.t*.9))
    }
    if(!landed&&f>=active.end.t){landed=true;if(audio)sound.strike(active.call==='Net',true)}
    if(f>=active.end.t+.20)showResult()
  }
  if(stage==='predict'||stage==='finish'){
    pose=0
    f=active.end.t*.55
    if(!reduced()){
      const phase=(elapsed/5.3+.39)%1
      f=active.end.t*(phase<.78?Math.min(1,phase/.78):1)
      pose=phase>.82?.39*clamp((.98-phase)/.16):clamp(f*.57,0,.39)
    }
  }
  if(stage==='lab'){
    if(rolling&&elapsed>.36){
      if(!fanTime&&audio)sound.strike()
      fanTime=Math.min(1.25,fanTime+dt*.26)
      if(fanTime>=1.25)setRolling(false)
      updateTime()
    }
    mode='play';f=fanTime;many=fanTime;pose=clamp(f,0,.39)
  }
  const pts=world.render(time,f,mode,many,pose)
  const reviewMode=stage==='result'
  const first=stage==='predict'
  const narrow=innerWidth<650
  pin('origin',pts.player,narrow?22:33,first)
  const stem=narrow?40:52
  const gap=reviewMode&&pts.before?pts.end.x-pts.before.x:Infinity
  const shift=Math.max(0,((narrow?134:172)-Math.abs(gap))/2)*(gap>=0?1:-1)
  pin('reference',pts.before,stem,reviewMode,-shift)
  pin('landing',pts.end,reviewMode?stem:narrow?28:40,first||reviewMode||(stage==='lab'&&f>=active.end.t),shift)
}
function tick(now){
  requestAnimationFrame(tick)
  if(lastFrame===undefined)lastFrame=now
  const diff=Math.max(0,(now-lastFrame)*.001)
  if(paused||lost||document.hidden){lastFrame=now;return}
  if(!dirty&&diff<1/62)return
  const dt=Math.min(diff,.25)
  time+=dt;lastFrame=now
  if(!dirty&&reduced()&&stage!=='play'&&!(stage==='lab'&&rolling)){
    if(time>messageUntil)el('note').classList.remove('show')
    return
  }
  dirty=false
  draw(dt)
}
async function boot(){
  await Promise.all([document.fonts.load('700 36px Sport'),document.fonts.load('italic 800 48px Sport'),document.fonts.load('650 16px Body')])
  el('hud').innerHTML=shell()
  el('paper').innerHTML=worksheet()
  wirePaper()
  world=createWorld(el('world'),{reduced,now:()=>time,view:name=>{view=name},
    lost:v=>{dirty=true;lost=v;note(v?'Graphics paused. Waiting for the device.':'Graphics restored')}})
  el('lab').setAttribute('aria-label','Explore 1M shots')
  prepare(0,true);bind();draw(0)
  document.documentElement.dataset.ready=world.name
  if(world.name==='Diagram'){
    el('world').setAttribute('aria-label','Tennis flight diagram. Drag to turn the view.')
    note('Using a court diagram because WebGL 2 is unavailable.',3.5)
  }
  requestAnimationFrame(tick)
}
boot().catch(e=>{console.error(e);el('hud').textContent='The court could not load. Try a browser with WebGL 2 enabled.'})
