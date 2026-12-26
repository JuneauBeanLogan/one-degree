import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const url = pathToFileURL(path.resolve('dist/index.html')).href
const out = process.env.OD_EXPORT_DIR
if (out) await mkdir(out, { recursive:true })
const faults = []
const browser = await chromium.launch({
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
})

async function openGame(diagram) {
  const page = await browser.newPage({
    viewport:diagram ? {width:390,height:844} : {width:1280,height:800},
    reducedMotion:diagram ? 'no-preference' : 'reduce',
    hasTouch:diagram, offline:true
  })
  page.setDefaultTimeout(45000)
  page.on('pageerror',err=>faults.push(err.message))
  page.on('console',msg=>{ if(msg.type()==='error') faults.push(msg.text().slice(0,300)) })
  page.on('request',req=>{ if(/^https?:/.test(req.url())) faults.push('Unexpected network request') })
  if (diagram) await page.addInitScript(()=>{
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type,...args) {
      return type === 'webgl2' ? null : original.call(this,type,...args)
    }
  })
  await page.goto(url)
  await page.locator('html[data-ready]').waitFor({state:'attached',timeout:100000})
  assert.equal(await page.locator('html').getAttribute('data-ready'),diagram ? 'Diagram':'3D')
  assert.equal(await page.locator('.choice').count(),3)
  return page
}

async function layout(page) {
  const issues = await page.evaluate(()=>{
    const errors = []
    const rect = sel=>document.querySelector(sel).getBoundingClientRect()
    if(rect('.wordmark').right>rect('nav').left) errors.push('Header collides')
    for(const el of document.querySelectorAll('header button, #bottom button, #bottom h1, .legend, .sliders input, output')) {
      const r = el.getBoundingClientRect()
      if(r.width<1 || r.left<0 || r.right>innerWidth+1 || r.top<0 || r.bottom>innerHeight+1) {
        errors.push((el.id || el.innerText)+' outside '+innerWidth+'px')
      }
    }
    if(document.querySelector('#labCall') && rect('#labCall').right>rect('#playFan').left) errors.push('Lab call collides')
    return errors
  })
  assert.deepEqual(issues,[])
}
const text = (p,sel)=>p.locator(sel).textContent()
async function desktop(){
  const p = await openGame(false)
  await layout(p)
  assert.match(await text(p,'#landing'),/9 cm in/)
  if(out) await p.screenshot({path:path.join(out,'One-Degree.png'),timeout:60000})
  const answers = [['2','1.13 m farther'],['3','54 cm inside'],['1','Into the net']]
  for(const [key,heading] of answers){
    await p.keyboard.press(key)
    await p.locator('#reference').waitFor({state:'visible'})
    assert.equal(await text(p,'#bottom h1'),heading)
    const a = await p.locator('#reference').boundingBox()
    const b = await p.locator('#landing').boundingBox()
    assert.ok(a && b && (a.x+a.width<=b.x || b.x+b.width<=a.x),'Shot labels overlap in '+heading)
    await p.locator('[data-act=next]').click()
  }
  assert.equal(await text(p,'#bottom h1'),'3 out of 3 correct')
  await p.locator('[data-act=again]').click()
  await p.locator('#lab').click()
  assert.match(await text(p,'.labPanel'),/1,002,001 shots/)
  assert.match(await text(p,'.labPanel'),/55.2% in/)
  assert.equal(await text(p,'#seconds'),'1.250 s')
  await p.locator('#angle').fill('1107')
  await p.getByRole('button',{name:'Increase angle'}).click()
  assert.equal(await text(p,'#degrees'),'11.08°')
  assert.equal(await text(p,'#labCall'),'Bullseye · 0.2 cm')
  await layout(p)
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('.choice').count(),3)
  await p.close()
  console.log('Passed desktop 3D, reduced motion, all three rounds, separate labels, score, restart and million-shot challenge')
}

async function phone(){
  const p = await openGame(true)
  await layout(p)
  await p.locator('#camera').tap()
  assert.match(await text(p,'#note'),/Baseline view/)
  await p.locator('#sound').tap()
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true')
  await p.keyboard.press('m')
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false')
  await p.locator('.choice').first().tap()
  assert.equal(await p.locator('.choice:disabled').count(),3)
  await p.locator('[data-act=next]').waitFor()
  assert.match(await text(p,'.eyebrow'),/You picked 12 cm/)
  await p.locator('[data-act=replay]').tap()
  await p.locator('[data-act=next]').waitFor()
  await p.locator('#lab').tap()
  await p.locator('#time').fill('640')
  assert.equal(await text(p,'#seconds'),'0.640 s')
  assert.equal(await text(p,'#playFan'),'Play')
  await p.locator('#playFan').tap()
  await p.waitForFunction(()=>+document.querySelector('#time').value>640)
  await p.locator('#playFan').tap()
  assert.equal(await text(p,'#playFan'),'Play')
  await p.locator('#aim').fill('0')
  assert.equal(await text(p,'#bearing'),'−16.00°')
  assert.match(await text(p,'#labCall'),/Wide/)
  await p.locator('#angle').fill('400')
  assert.equal(await text(p,'#labCall'),'Into the net')
  await p.locator('#angle').fill('1400')
  assert.match(await text(p,'#labCall'),/long/)
  for(const [width,height] of [[320,568],[375,667],[844,390],[390,844]]){
    await p.setViewportSize({width,height})
    await layout(p)
  }
  await p.locator('#lab').tap()
  assert.equal(await text(p,'#bottom h1'),'1.13 m farther')
  await p.locator('#help').tap()
  await p.locator('#helpDialog [data-act=sheet]').tap()
  await p.locator('#paper[open]').waitFor()
  assert.equal(await p.locator('#paper a').getAttribute('href'),'https://extraset.fun/grade/6/lesson/l23')
  const check=p.locator('#answers [type=submit]')
  await check.tap()
  assert.equal(await text(p,'#checked'),'Enter an answer first.')
  await p.locator('#q0').fill('-9')
  await check.tap()
  assert.match(await text(p,'#feedback0'),/^Try again/)
  await check.tap()
  await check.tap()
  assert.match(await text(p,'#feedback0'),/distance is 9 cm/)
  for(const [i,value] of ['9','111','1,11','64','50','21'].entries())await p.locator('#q'+i).fill(value)
  await check.tap()
  assert.equal((await text(p,'#checked')).trim(),'6 of 6 answered correctly.')
  assert.equal(await p.locator('.feedback.good').count(),6)
  // A filled-in game should still print a blank student handout.
  await p.locator('#q0').fill('9101703')
  const pdf=await p.pdf({path:out?path.join(out,'One-Degree-worksheet-and-key.pdf'):undefined,format:'Letter',printBackground:true,tagged:true})
  assert.equal(pdf.subarray(0,5).toString(),'%PDF-')
  assert.equal(await p.locator('#solutions').evaluate(el=>el.open),false)
  await p.locator('#closePaper').tap()
  await p.reload()
  await p.locator('html[data-ready]').waitFor({state:'attached'})
  assert.equal(await p.locator('#q0').inputValue(),'')
  assert.equal(await p.evaluate(()=>document.querySelector('dialog[open]')),null)
  await p.close()
  console.log('Passed diagram fallback, touch, sound controls, animation, replay, aim, time slider, phone layouts, feedback, print and reload')
}
try {
  if(process.argv[2]!=='phone') await desktop()
  if(process.argv[2]!=='desktop') await phone()
  assert.deepEqual(faults,[])
  console.log('Passed offline loading without external requests or browser errors')
} finally {
  await browser.close()
}
