import assert from 'node:assert/strict'
import { button, checkpoint, errors, launch, pause, snapshot, tap, visit } from './mobile-walk-fixture.mjs'

const browser = await launch()
const ctx = await browser.createBrowserContext()
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), checkpoint)
const compact = !!process.env.RETSU_RESIDENT_SMOKE

// Each pose is a walkable approach to a character. Use the public resume flow, with no debug store.
const actors = {
  iwao: [-1.45,23.65,.38,['letter','doorbell']],
  setsuna: [2.65,19.8,-.82,['watchbell']],
  lara: [7.55,24.7,-1.1,['reflection']],
  tsumugi: [-25.15,-14.75,.27,['herbarium','bookmark']],
  raizo: [-33.2,-13.85,.69,['correction']],
  kyoya: [-21.9,-19.15,.87,['rubbing','prism']],
  mizuki: [25.65,13.35,-.61,['saucer','wick']],
  haruki: [31.9,14.25,-.7,['wind']],
  ranmaru: [22.3,8.1,-.6,['receipt']],
  chosen: [24.05,-16.75,-.28,['pennant','nightlamp']],
}
const paths = Object.values(actors).flatMap(actor => actor[3])
const secrets = { iwao: ['minha filha','ela trocou'], haruki: ['Escuta o balde','cabeça da cabra'], chosen: ['outras nove','gente cresceu'] }
const first = {}

async function encounter(page, id, option, motion) {
  const [x,z,a,memories] = actors[id]
  const pose = { kind: 'free', x: x + 3.25*Math.sin(a), z: z + 3.25*Math.cos(a), yaw: -a, pitch: -.18 }
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:motion?'no-preference':'reduce'}])
  await page.evaluate((key,pose,paths,option,motion) => {
    localStorage.setItem(key,JSON.stringify(pose))
    localStorage.setItem('retsu-motion-v1',motion?'play':'pause')
    localStorage.setItem('retsu-light-v1',motion?'night':'sunset')
    for (const path of paths) {
      if (path==='saucer') localStorage.setItem('retsu-garden-saucer-v1',option?'sand':'water')
      else localStorage.setItem('retsu-path-choice-v1/'+path,String(option))
    }
  },checkpoint,pose,paths,option,motion)
  await page.reload({waitUntil:'domcontentloaded'})
  await tap(page,button('Retomar caminhada'))
  await page.waitForSelector('.walk-speak',{visible:true})
  await pause(500)
  assert.deepEqual(await stored(page),pose)
  if (option === 0 || motion) await snapshot(page,'walk-'+id+'-'+option)
  if (motion) await page.keyboard.press('q')
  else await tap(page,'.walk-speak')
  const dialog = '.walk-talk[open][data-resident="'+id+'"]'
  await page.waitForSelector(dialog,{visible:true,timeout:15000})
  if (motion) await page.waitForSelector(dialog+' video[data-playing=true]')
  else assert.equal(await page.$(dialog+' video'),null)
  await page.waitForFunction(()=>document.querySelector('.walk-talk img')?.naturalWidth>0)
  const topics = await page.$$eval('[data-memory]',items=>items.map(el=>el.dataset.memory))
  assert.deepEqual(topics.sort(),[...memories].sort())
  for (const path of memories) {
    const sel = '[data-memory="'+path+'"]'
    await tap(page,sel+' summary')
    await page.waitForSelector(sel+'[open] p')
    const line = await page.$eval(sel+' p',el=>el.textContent)
    assert.ok(line.length>55,path)
    if (option === 0) first[path]=line
    else if (first[path]) assert.notEqual(first[path],line,path)
  }
  if (id in secrets) {
    const sel = '[data-secret="'+id+'"]'
    await tap(page,sel+' summary')
    await tap(page,sel+' button')
    const answer = await page.waitForSelector(sel+' [role="status"]')
    assert.ok((await answer.evaluate(el=>el.textContent)).includes(secrets[id][option]))
    await snapshot(page,'secret-'+id+'-'+option)
  } else assert.equal(await page.$('[data-secret]'), null)
  if (id==='iwao' && option===0) {
    await tap(page,'.walk-talk [data-topic]')
    await tap(page,'.walk-talk [data-dialogue-choice="0"]')
    await page.waitForSelector('.walk-talk .encounter-answered')
    await tap(page,'.walk-talk .encounter-topics-back')
    await page.waitForSelector('.walk-talk [data-topic] small')
  }
  const bounds = await page.$eval(dialog,el=>{
    const r=el.getBoundingClientRect(), b=el.querySelector('.walk-resume').getBoundingClientRect()
    const script=el.querySelector('.quest-script')
    return r.left >= 0 && r.right <= innerWidth && b.bottom <= innerHeight && b.height>=44 && script.scrollWidth<=script.clientWidth+1
  })
  assert.ok(bounds,'Diálogo não cabe na tela de '+id)
  await page.keyboard.press('w')
  if (motion) await page.keyboard.press('Escape')
  else await tap(page,button('Voltar à caminhada'))
  await page.waitForSelector('.walk-speak',{visible:true})
  assert.deepEqual(await stored(page),pose)
  console.log(id,option,'·',memories.join(', '),id in secrets?'· cena':'')
}

async function steer(page) {
  const el=await page.waitForSelector('.free-walk-pad',{visible:true})
  const {x,y,width,height}=await el.boundingBox()
  const center={x:Math.round(x+width/2),y:Math.round(y+height/2),id:1}
  const start=await stored(page)
  const cdp=await page.createCDPSession()
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
  try {
    await touch('touchStart',center)
    const look={x:184,y:203,id:2}
    await touch('touchStart',center,look)
    const push={x:center.x+26,y:center.y-79,id:1}
    await touch('touchMove',push,{...look,x:252})
    await page.waitForSelector('.free-walk-pad[data-running=true]',{timeout:5000})
    await page.waitForFunction((key,from)=>{
      const next=JSON.parse(localStorage.getItem(key))
      return Math.abs(next.yaw-from.yaw)>.15 && Math.hypot(next.x-from.x,next.z-from.z)>.25
    },{timeout:8500},checkpoint,start)
    assert.equal((await el.boundingBox()).y,y)
    await snapshot(page,'steering')
  } finally {
    await touch('touchCancel')
    await cdp.detach()
  }
  await page.waitForSelector('.free-walk-pad:not([data-running])')
  await pause(1600)
  const stop=await stored(page)
  await pause(1600)
  assert.deepEqual(await stored(page),stop)
  await page.reload({waitUntil:'domcontentloaded'})
  await tap(page,button('Retomar caminhada'))
  await page.waitForSelector('.free-walk-pad')
  assert.deepEqual(await stored(page),stop)
  console.log('Dois toques · corrida, câmera, parada, retomada')
}

try {
  const page=await visit(ctx,true)
  page.on('console',msg=>{if(msg.type()==='error' && /WebGL|SHADER|THREE|Uncaught/i.test(msg.text())) errors.push(msg.text())})
  // Observe the real Web Audio nodes to check the bell to the right of Iwao.
  if (!compact) await page.evaluateOnNewDocument(()=>{
    window.walkPans=[]
    const create=AudioContext.prototype.createStereoPanner
    AudioContext.prototype.createStereoPanner=function() {
      const node=create.call(this)
      window.walkPans.push(node)
      return node
    }
  })
  await encounter(page,'iwao',0,false)
  if (!compact) {
    const control=await page.$('.walk-sound')
    assert.equal(await control.evaluate(el=>el.ariaPressed),'false')
    await tap(page,button('Ativar som'))
    await page.waitForFunction(()=>window.walkPans.some(n=>n.context.state==='running' && n.pan.value>.5),{timeout:25000})
    await tap(page,button('Desativar som'))
    assert.equal(await control.evaluate(el=>el.ariaPressed),'false')
    console.log('Som ligado e desligado na caminhada · sino à direita')
  }
  await steer(page)
  if (!compact) {
    for (const id of Object.keys(actors).slice(1)) await encounter(page,id,0,false)
    await page.setViewport({width:740,height:360,isMobile:true,hasTouch:true})
    for (const id of Object.keys(actors)) await encounter(page,id,1,id==='chosen')
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
