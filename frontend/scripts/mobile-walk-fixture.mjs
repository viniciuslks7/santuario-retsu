import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const url = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const checkpoint = 'retsu-walk-checkpoint-v1'
export const launch = () => puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args: process.env.CI ? ['--no-sandbox','--enable-unsafe-swiftshader'] : [],
})
export const errors = []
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

export { url, checkpoint, button, pause, visit, tap, holdUntil, drag, snapshot }
