import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const url = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const checkpoint = 'retsu-walk-checkpoint-v1'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: process.env.CI ? ['--no-sandbox','--enable-unsafe-swiftshader'] : [],
})
const errors = []
const button = name => '::-p-aria(' + name + '[role="button"])'
const pause = ms => new Promise(resolve => setTimeout(resolve,ms))
async function visit(context, completed = false) {
  const page = await context.newPage()
  page.setDefaultTimeout(70000)
  page.on('pageerror',e => errors.push(e.message))
  await page.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true })
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}])
  await page.evaluateOnNewDocument(done => {
    localStorage.setItem('retsu-text-v1','large')
    if (done && !localStorage.getItem('retsu-gamebook-v1')) {
      const ids = 'iwao setsuna lara tsumugi raizo kyoya mizuki haruki ranmaru chosen'.split(' ')
      localStorage.setItem('retsu-gamebook-v1',JSON.stringify({active:'chosen', answers:Object.fromEntries(ids.map(id=>[id,1]))}))
    }
  },completed)
  await page.goto(url,{waitUntil:'domcontentloaded'})
  return page
}
async function tap(page,selector) {
  const el = await page.waitForSelector(selector,{visible:true})
  await el.scrollIntoView()
  await el.tap()
}
async function holdUntil(page,selector,condition,arg) {
  const el = await page.waitForSelector(selector,{visible:true})
  const {x,y,width,height} = await el.boundingBox()
  await page.touchscreen.touchStart(x+width/2,y+height/2)
  try { await page.waitForFunction(condition,{},arg) } finally { await page.touchscreen.touchEnd() }
}
async function drag(page,dx,dy=0) {
  const parts = Math.max(1,Math.ceil(Math.abs(dx)/160))
  for (let i=0;i<parts;i++) {
    const sx = dx>0 ? 62 : 251
    await page.touchscreen.touchStart(sx,206)
    for(let n=1;n<=8;n++) await page.touchscreen.touchMove(sx+dx*n/(parts*8),206+dy*n/(parts*8))
    await page.touchscreen.touchEnd()
  }
}
async function snapshot(page,label) {
  if (!process.env.RETSU_CAPTURES) return
  await page.waitForFunction(() => {
    const canvas = document.querySelector('.scene-viewport canvas')
    if (!canvas) return false
    const {width,height} = canvas.getBoundingClientRect()
    return height > 0 && Math.abs(canvas.width/canvas.height - width/height) < .025
  })
  await mkdir(process.env.RETSU_CAPTURES,{recursive:true})
  await page.screenshot({path:path.join(process.env.RETSU_CAPTURES,label+'.png')})
}
async function markGarden(page) {
  await tap(page,button('Mapa'))
  await tap(page,'.atlas-pin-mode')
  await tap(page,'.atlas-pin[data-site="oasis"]')
  await tap(page,button('Caminhar até a marca'))
}
const read = page => page.evaluate(key=>JSON.parse(localStorage.getItem(key)),checkpoint)

try {
  const story = await browser.createBrowserContext()
  let page = await visit(story)
  await tap(page,'.quest-opening .quest-primary')
  await tap(page,'[data-answer="1"]')
  await markGarden(page)
  await holdUntil(page,'.trail-forward',()=>document.querySelector('#trail-progress')?.value>=31)
  await tap(page,button('Olhar à direita'))
  await page.waitForFunction(key=>Math.abs(JSON.parse(localStorage.getItem(key))?.yaw ?? 0)>.02,{},checkpoint)
  const progress = await page.$eval('#trail-progress',el=>el.value)
  await page.close()
  page = await visit(story)
  // Closing the tab flushes the final frame, including any remaining turn after the tap.
  const saved = await read(page)
  assert.ok(Math.abs(saved.yaw) > .02)
  await tap(page,button('Retomar caminhada'))
  await page.waitForFunction(p=>Math.abs(document.querySelector('#trail-progress')?.value-p)<=1,{},progress)
  assert.equal((await read(page)).yaw,saved.yaw)
  await holdUntil(page,'.trail-forward',()=>document.querySelector('#trail-progress')?.value>=94)
  await tap(page,button('Examinar marco'))
  await snapshot(page,'jardins-trilha-pires')
  await tap(page,button('Virar para colher água'))
  await page.waitForSelector('.trail-note [data-choice="water"]')
  await tap(page,button('Fechar anotação'))
  await tap(page,button('Rever marco'))
  assert.match(await page.$eval('.trail-note',el=>el.innerText),/Uma ave/)
  await snapshot(page,'jardins-agua')
  await tap(page,button('Continuar'))
  assert.equal(await read(page),null)
  await story.close()
  console.log('OK · Trilha por toque, aba fechada e reaberta, ângulo e progresso restaurados, pires com água.')

  const free = await browser.createBrowserContext()
  page = await visit(free,true)
  await tap(page,'.quest-opening .quest-primary')
  await markGarden(page)
  const guide = '.waypoint-guide[data-waypoint="oasis"]'
  await page.waitForSelector(guide,{visible:true})
  // Approach along the centre of the gate. The east pillar obstructs the straight line to the shore.
  await holdUntil(page,'[data-move="forward"]',key=>JSON.parse(localStorage.getItem(key))?.z<24,checkpoint)
  await drag(page,90,16)
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?.yaw>.2,{},checkpoint)
  const lifecycle = await page.createCDPSession()
  await tap(page,'.walk-cruise')
  await page.waitForSelector('.walk-cruise[aria-pressed="true"]')
  await lifecycle.send('Page.setWebLifecycleState',{state:'frozen'})
  await lifecycle.send('Page.setWebLifecycleState',{state:'active'})
  await page.bringToFront()
  await page.waitForSelector('.walk-cruise[aria-pressed="false"]')
  await lifecycle.detach()
  const before = await read(page)
  await page.close()
  page = await visit(free)
  await tap(page,button('Retomar caminhada'))
  await page.waitForSelector(guide)
  const after=await read(page)
  for(const k of ['x','z','yaw','pitch']) assert.ok(Math.abs(before[k]-after[k])<.001,'restaurar '+k)
  assert.equal(await page.$eval('.walk-cruise',el=>el.ariaPressed),'false')
  await snapshot(page,'jardins-bussola')
  let bends = 0
  for(let i=0;i<160;i++){
    const state=await page.$eval(guide,el=>({arrived:el.dataset.arrived==='true',angle:parseFloat(el.querySelector('i').style.transform.replace('rotate(','') || '0')}))
    if(state.arrived)break
    const angle=state.angle>180?state.angle-360:state.angle
    if(Math.abs(angle)>7){
      if(await page.$eval('.walk-cruise',el=>el.ariaPressed==='true')) await tap(page,'.walk-cruise')
      await drag(page,angle*Math.PI/180/.0049)
      bends++
    } else if(await page.$eval('.walk-cruise',el=>el.ariaPressed==='false')) await tap(page,'.walk-cruise')
    assert.doesNotMatch(await page.$eval('.free-walk-dock',el=>el.innerText),/Contorne o obstáculo/)
    await pause(160)
  }
  await page.waitForSelector(guide+'[data-arrived="true"]',{timeout:2500})
  assert.ok(bends>=2)
  await tap(page,button('Interagir'))
  await tap(page,button('Deixar como está'))
  await tap(page,button('Voltar à caminhada'))
  await page.waitForSelector(guide+'[data-arrived="true"]')
  await tap(page,button('Interagir'))
  assert.match(await page.$eval('.location-content [data-choice="sand"]',el=>el.textContent),/rastros/)
  await tap(page,button('Voltar à caminhada'))
  await snapshot(page,'jardins-chegada')
  await page.close()
  page = await visit(free)
  await tap(page,button('Retomar caminhada'))
  await page.waitForSelector(guide+'[data-arrived="true"]')
  await tap(page,button('Interagir'))
  assert.match(await page.$eval('.location-content [data-choice="sand"]',el=>el.textContent),/rastros/)
  await page.close()
  page = await visit(free)
  await tap(page,button('Escolher partida'))
  await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),tap(page,'.save-new')])
  await page.waitForSelector('.quest-opening .quest-primary')
  assert.match(await page.$eval('.quest-opening .quest-primary',el=>el.textContent),/Chegar aos portões/)
  await tap(page,button('Escolher partida'))
  await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),tap(page,'[data-save-id="main"] .save-open')])
  await tap(page,button('Retomar caminhada'))
  await page.waitForSelector(guide+'[data-arrived="true"]')
  await tap(page,button('Interagir'))
  await page.waitForSelector('.location-content [data-choice="sand"]')
  assert.deepEqual(errors,[])
  console.log('OK · Portões aos Jardins sem reabrir o mapa, bússola seguida por toque, posição e câmera recuperadas, rastros na revisita.')
} finally {await browser.close()}
