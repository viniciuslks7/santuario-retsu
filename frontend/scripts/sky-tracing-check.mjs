import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
const shared = new URL(base)
shared.searchParams.set('ceu', 'heron')
const chart = 'dialog.star-chart[open]'
const tracing = '.sky-view[data-tracing="true"] .sky-trace'
const draftKey = 'retsu-observatory-drafts-v1'
const completedKey = 'retsu-observatory-v1'
const errors = new Set()
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})

const aria = (label) => `::-p-aria(${label}[role="button"])`
const stored = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null'), key)
const sameOrigin = (url) => new URL(url).origin === base.origin

async function setup(page, touch = false) {
  page.setDefaultTimeout(30000)
  await page.setViewport(touch
    ? { width: 320, height: 568, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
    : { width: 1280, height: 800, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', (error) => errors.add(error.message))
  page.on('response', (response) => {
    if (sameOrigin(response.url()) && response.status() >= 400) errors.add(response.status() + ' ' + response.url())
  })
  page.on('requestfailed', (request) => {
    const reason = request.failure()?.errorText
    if (sameOrigin(request.url()) && reason !== 'net::ERR_ABORTED') errors.add(reason + ' ' + request.url())
  })
  await page.evaluateOnNewDocument(() => {
    if (!localStorage.getItem('retsu-gamebook-v1')) {
      localStorage.setItem('retsu-gamebook-v1', JSON.stringify({
        active: 'tsumugi', answers: { iwao: 0, setsuna: 0, tsumugi: 0 },
      }))
    }
  })
}

async function activate(page, selector, touch = false) {
  const element = await page.waitForSelector(selector, { visible: true })
  if (touch) await element.tap()
  else {
    await element.focus()
    await page.keyboard.press('Enter')
  }
}

const progressInSky = (page, count) => page.waitForSelector(tracing + '[data-trace-count="' + count + '"]', { visible: true })
const progressInChart = (page, count) => page.waitForSelector(chart + ' [data-trace-length="' + count + '"]', { visible: true })
const starInSky = (page, name, touch) => activate(page, tracing + ' ' + aria(name), touch)
const skyReturn = (page) => activate(page, '.sky-view ' + aria('Voltar à carta'))

async function enterSky(page, count, touch = false) {
  await activate(page, chart + ' ' + aria('Traçar no céu 3D'), touch)
  await progressInSky(page, count)
}

async function clickCaudaOnCanvas(page) {
  const canvas = await page.waitForSelector('.scene-viewport canvas', { visible: true })
  // Wait for the resized camera and the first trace frame before raycasting.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const box = await canvas.boundingBox()
  assert.ok(box && box.width === 1280 && box.height === 800, 'O clique requer a tomada da lente em 1280 × 800')
  // Centre of the Cauda ring in the fixed desktop tracing shot.
  const x = box.x + box.width * .358
  const y = box.y + box.height * .534
  const hitsCanvas = await canvas.evaluate((element, left, top) => document.elementFromPoint(left, top) === element, x, y)
  assert.ok(hitsCanvas, 'A Cauda deve estar acessível pelo Canvas')
  await page.mouse.click(x, y)
  await progressInSky(page, 1)
}

async function loseContext(page) {
  return page.$eval('.scene-viewport canvas', (canvas) => {
    const extension = canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')
    if (!extension) return false
    extension.loseContext()
    return true
  })
}

try {
  const desktop = await browser.newPage()
  await setup(desktop)
  await desktop.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await progressInChart(desktop, 0)
  await enterSky(desktop, 0)
  await clickCaudaOnCanvas(desktop)
  await starInSky(desktop, 'Asa')
  assert.match(await desktop.$eval(tracing + ' [role="status"]', (note) => note.textContent), /Procure a estrela Peito/)
  await progressInSky(desktop, 1)
  await starInSky(desktop, 'Peito')
  await progressInSky(desktop, 2)
  assert.equal((await stored(desktop, draftKey)).heron, 2)

  await skyReturn(desktop)
  await progressInChart(desktop, 2)
  await desktop.reload({ waitUntil: 'domcontentloaded' })
  await progressInChart(desktop, 2)
  await enterSky(desktop, 2)
  const contextLost = await loseContext(desktop)
  if (contextLost) {
    await desktop.waitForSelector('.scene-viewport canvas', { hidden: true })
    await progressInChart(desktop, 2)
    assert.equal(await desktop.$(tracing), null)
    assert.equal(await desktop.$(chart + ' .star-trace-at-night'), null)
  } else {
    await skyReturn(desktop)
    await progressInChart(desktop, 2)
  }
  await activate(desktop, chart + ' ' + aria('Asa'))
  await progressInChart(desktop, 3)
  assert.equal((await stored(desktop, draftKey)).heron, 3)

  const mobile = await browser.newPage()
  await setup(mobile, true)
  await mobile.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await progressInChart(mobile, 3)
  await enterSky(mobile, 3, true)
  for (const name of ['Ombro', 'Olho', 'Bico']) await starInSky(mobile, name, true)
  await progressInSky(mobile, 6)
  await activate(mobile, tracing + ' ' + aria('Ler a memória'), true)
  await mobile.waitForSelector(chart + ' .star-discovery', { visible: true })
  assert.ok((await stored(mobile, completedKey)).includes('heron'))
  assert.equal((await stored(mobile, draftKey)).heron, undefined)
  assert.deepEqual([...errors], [])
  const recovery = contextLost ? 'perda de WebGL recuperada' : 'extensão de perda de WebGL indisponível'
  console.log('Traçado 3D OK · Cauda no Canvas, rascunho após recarga, teclado e toque em 320 px · ' + recovery + '.')
} finally {
  await browser.close()
}
