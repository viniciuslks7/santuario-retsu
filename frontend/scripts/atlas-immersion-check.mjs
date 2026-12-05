import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

const url = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const captures = process.env.RETSU_CAPTURES
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [],
})
const errors = []
const pin = (site) => '.atlas-pin[data-site="' + site + '"]'
const aria = (label) => '::-p-aria(' + label + '[role="button"])'

async function capture(page, name) {
  if (!captures) return
  await mkdir(captures, { recursive: true })
  await page.screenshot({ path: join(captures, name + '.png') })
}

async function touch(page, selector) {
  const el = await page.waitForSelector(selector, { visible: true })
  await el.scrollIntoView()
  await el.tap()
}

async function checkMarks(page, main, extras) {
  await page.waitForSelector('.expedition-map[open] .atlas-pin')
  for (const [mark, expected] of [['objective', main ? [main] : []], ['discovery', extras]]) {
    const actual = await page.$$eval('.atlas-pin:has(.atlas-' + mark + ')', (pins) => pins.map((el) => el.dataset.site).sort())
    assert.deepEqual(actual, [...expected].sort())
  }
}

try {
  const page = await browser.newPage()
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true })
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('retsu-text-v1', 'large')
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.includes('webgl') ? null : get.call(this, type, ...args)
    }
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await touch(page, aria('Chegar aos portões'))
  await touch(page, aria('Mapa'))
  await checkMarks(page, 'gate', [])
  await touch(page, aria('Fechar mapa'))
  await touch(page, '[data-answer="1"]')
  const dialogue = await page.$eval('.quest-speech', (el) => el.textContent)
  await touch(page, aria('Mapa'))
  await checkMarks(page, 'oasis', ['gate'])
  assert.equal(await page.$(pin('fortress')), null)
  await capture(page, 'atlas-marcas-celular')
  await touch(page, pin('oasis'))
  assert.match(await page.$eval('.atlas-current-goal', (el) => el.textContent), /Mizuki/)
  await touch(page, pin('gate'))
  assert.match(await page.$eval('[data-meet="iwao"] .atlas-unread', (el) => el.textContent), /4 assuntos/)
  await touch(page, aria('Fechar mapa'))
  assert.equal(await page.$eval('.quest-speech', (el) => el.textContent), dialogue)
  assert.match(await page.$eval('.quest-scene-fallback', (el) => getComputedStyle(el).backgroundImage), /region-gate/)
  await touch(page, '.quest-sidepaths-toggle')
  await touch(page, aria('Conversar com Iwao'))
  await page.waitForSelector('[data-topic]', { visible: true })
  const topics = await page.$$eval('[data-topic]', (topics) => topics.map((el) => el.dataset.topic))
  assert.equal(topics.length, 4)
  for (const topic of topics) {
    await touch(page, '[data-topic="' + topic + '"]')
    await touch(page, '[data-dialogue-choice="0"]')
    await touch(page, '.encounter-topics-back')
  }
  await touch(page, aria('Encerrar conversa'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await touch(page, aria('Continuar travessia'))
  await touch(page, aria('Mapa'))
  await checkMarks(page, 'oasis', [])
  await touch(page, pin('oasis'))
  await touch(page, '.atlas-current-goal')
  await page.waitForSelector('.quest[data-chapter="mizuki"]')
  assert.match(await page.$eval('.quest-scene-fallback', (el) => getComputedStyle(el).backgroundImage), /region-oasis/)
  await page.close()
  console.log('OK · Mapa em 320 px, região correta, retorno à fala de Iwao e descobertas salvas ao chegar aos Jardins.')

  const reliefContext = await browser.createBrowserContext()
  const relief = await reliefContext.newPage()
  relief.on('pageerror', (error) => errors.push(error.message))
  relief.setDefaultTimeout(65000)
  await relief.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true })
  await relief.evaluateOnNewDocument(() => localStorage.setItem('retsu-text-v1', 'large'))
  await relief.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await relief.goto(url, { waitUntil: 'domcontentloaded' })
  await touch(relief, aria('Chegar aos portões'))
  await touch(relief, '[data-answer="1"]')
  await relief.waitForSelector('.scene-viewport canvas')
  await touch(relief, aria('Mapa'))
  await relief.waitForSelector('.atlas-view-toggle', { visible: true })
  assert.ok(await relief.$$eval('.atlas-pin', (pins) => pins.every((pin) => {
    const b = pin.getBoundingClientRect()
    return b.width >= 44 && b.height >= 44 && pin.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
  })), 'Os destinos precisam estar ao alcance antes de rolar a planta')
  await capture(relief, 'atlas-planta-320-com-relevo')
  await relief.setViewport({ width: 740, height: 375, isMobile: true, hasTouch: true })
  await touch(relief, aria('Relevo 3D'))
  const goal = '.relief-mark[data-site="oasis"]'
  await relief.waitForSelector(goal + ' .atlas-objective', { visible: true })
  await relief.waitForSelector('.relief-mark[data-site="gate"] .atlas-discovery', { visible: true })
  const canvas = await relief.waitForSelector('.relief-atlas canvas')
  const box = await canvas.boundingBox()
  assert.ok(box.width > 160 && box.height > 85)
  const xAtGoal = () => relief.$eval(goal, (el) => el.getBoundingClientRect().x)
  const before = await xAtGoal()
  const marker = await (await relief.waitForSelector(goal)).boundingBox()
  const x = marker.x + marker.width / 2
  const y = marker.y + marker.height / 2
  await relief.touchscreen.touchStart(x, y)
  for (let step = 1; step <= 8; step++) await relief.touchscreen.touchMove(x - step * 8, y + step)
  await relief.touchscreen.touchEnd()
  await relief.waitForFunction((selector, x) => Math.abs(document.querySelector(selector).getBoundingClientRect().x - x) > 3, {}, goal, before)
  assert.match(await relief.$eval('.atlas-log h3', (el) => el.textContent), /Portões/, 'Arrastar uma marca iniciou uma visita')
  await capture(relief, 'atlas-relevo-girado')
  // Touch the projected destination after the last camera update reaches the screen.
  await relief.waitForFunction(async (selector) => {
    const el = document.querySelector(selector)
    const before = el.getBoundingClientRect()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const after = el.getBoundingClientRect()
    return Math.hypot(after.x - before.x, after.y - before.y) < .25 &&
      el.contains(document.elementFromPoint(after.x + after.width / 2, after.y + after.height / 2))
  }, {}, goal)
  await touch(relief, goal)
  await relief.waitForFunction(() => document.querySelector('.atlas-log h3')?.textContent.includes('Jardins'))
  await touch(relief, aria('Fechar mapa'))
  assert.equal(await relief.$eval(':focus', (el) => el.textContent), 'Mapa')
  assert.ok(await relief.$('.quest[data-chapter="iwao"] .quest-portrait img'))
  assert.ok(await relief.$('.scene-viewport canvas'))
  assert.deepEqual(errors, [])
  console.log('OK · Giro do relevo, marca presa ao destino, seleção por toque e retorno ao encontro em 3D.')
} finally {
  await browser.close()
}
