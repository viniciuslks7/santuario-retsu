import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import puppeteer from 'puppeteer-core'

const base = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: process.env.CI ? ['--no-sandbox', '--enable-unsafe-swiftshader'] : [],
})
const errors = []
const aria = (name) => '::-p-aria(' + name + '[role="button"])'
const pin = (id) => '.atlas-pin[data-site="' + id + '"]'
const guide = '.waypoint-guide'

async function openPage(completed) {
  const context = await browser.createBrowserContext()
  const page = await context.newPage()
  page.setDefaultTimeout(65000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument((done) => {
    localStorage.setItem('retsu-text-v1', 'large')
    if (done && !localStorage.getItem('retsu-gamebook-v1')) {
      const ids = 'iwao setsuna lara tsumugi raizo kyoya mizuki haruki ranmaru chosen'.split(' ')
      localStorage.setItem('retsu-gamebook-v1', JSON.stringify({ active: 'chosen', answers: Object.fromEntries(ids.map((id) => [id, 1])) }))
    }
  }, completed)
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  await tap(page, '.quest-opening .quest-primary')
  await page.waitForSelector('.scene-viewport canvas', { visible: true })
  return page
}

async function tap(page, selector) {
  const control = await page.waitForSelector(selector, { visible: true })
  await control.scrollIntoView()
  await control.tap()
}

async function capture(page, name) {
  if (!process.env.RETSU_CAPTURES) return
  await mkdir(process.env.RETSU_CAPTURES, { recursive: true })
  await page.screenshot({ path: join(process.env.RETSU_CAPTURES, name + '.png') })
}

try {
  const story = await openPage(false)
  await tap(story, '[data-answer="1"]')
  await tap(story, aria('Mapa'))
  await tap(story, '.atlas-pin-mode')
  assert.equal(await story.$eval(pin('archive'), (el) => el.getAttribute('aria-disabled')), 'true')
  await tap(story, pin('oasis'))
  await story.waitForSelector(pin('oasis') + ' .atlas-personal')
  await tap(story, aria('Caminhar até a marca'))
  await story.waitForSelector('.trail-stage ' + guide + '[data-waypoint="oasis"]', { visible: true })
  const distance = () => story.$eval(guide + ' small', (el) => Number(el.textContent.match(/(\d+) m/)?.[1]))
  const initial = await distance()
  await story.keyboard.down('w')
  try { await story.waitForFunction((start) => Number(document.querySelector('.waypoint-guide small')?.textContent.match(/(\d+) m/)?.[1]) < start - 2, {}, initial) }
  finally { await story.keyboard.up('w') }
  await tap(story, '.trail-banner button')
  await story.waitForSelector('.quest[data-chapter="iwao"] .quest-scroll')
  await story.reload({ waitUntil: 'domcontentloaded' })
  await tap(story, aria('Continuar travessia'))
  await tap(story, aria('Mapa'))
  await story.waitForSelector(pin('oasis') + ' .atlas-personal')
  await tap(story, aria('Remover marca'))
  assert.equal(await story.$('.atlas-personal'), null)
  await story.browserContext().close()
  console.log('OK · Marca na trilha dos Jardins, distância restante, cancelamento, persistência e remoção.')

  const free = await openPage(true)
  await tap(free, aria('Mapa'))
  await tap(free, aria('Relevo 3D'))
  await tap(free, '.atlas-pin-mode')
  await tap(free, '.relief-mark[data-site="gate"]')
  await free.waitForSelector('.relief-mark[data-site="gate"] .atlas-personal')
  await tap(free, aria('Caminhar até a marca'))
  const current = guide + '[data-waypoint="gate"]'
  await free.waitForSelector(current, { visible: true })
  assert.match(await free.$eval(current, (el) => el.textContent), /Em frente.*8 m/)
  await capture(free, 'caminhada-bussola-320')
  await free.touchscreen.touchStart(85, 212)
  for (let x = 105; x <= 285; x += 20) await free.touchscreen.touchMove(x, 212)
  await free.touchscreen.touchEnd()
  await free.waitForFunction(() => document.querySelector('.waypoint-reader')?.textContent.includes('esquerda'))
  await free.touchscreen.touchStart(285, 212)
  for (let x = 265; x >= 85; x -= 20) await free.touchscreen.touchMove(x, 212)
  await free.touchscreen.touchEnd()
  await free.waitForFunction(() => document.querySelector('.waypoint-reader')?.textContent.includes('Em frente'))
  await tap(free, '.walk-cruise')
  await free.waitForSelector(current + '[data-arrived="true"]')
  assert.equal(await free.$eval('.walk-cruise', (el) => el.getAttribute('aria-pressed')), 'false')
  await tap(free, aria('Interagir'))
  await tap(free, aria('Voltar à caminhada'))
  await free.waitForSelector(current + '[data-arrived="true"]')
  await tap(free, '.free-walk-heading ' + aria('Mapa'))
  await free.waitForSelector('dialog.walk-chart[open]')
  assert.equal(await free.$('.walk-chart [data-site="fortress"]'), null)
  await capture(free, 'caminhada-mapa-320')
  await tap(free, '.walk-chart ' + pin('archive'))
  await free.waitForSelector(guide + '[data-waypoint="archive"]', { visible: true })
  await tap(free, '.walk-cruise')
  await free.waitForSelector('.walk-cruise[aria-pressed="true"]')
  await free.keyboard.press('w')
  await free.waitForSelector('.walk-cruise[aria-pressed="false"]')
  await tap(free, '.walk-cruise')
  await free.waitForSelector('.walk-cruise[aria-pressed="true"]')
  // The archive is west of here. Walking north meets solid scenery before the destination.
  await free.waitForFunction(() => document.querySelector('.free-walk-target')?.textContent.includes('Contorne o obstáculo'))
  assert.equal(await free.$eval('.walk-cruise', (el) => el.getAttribute('aria-pressed')), 'false')
  assert.equal(await free.$eval(guide, (el) => el.dataset.arrived), 'false')
  await free.keyboard.press('m')
  await free.waitForSelector('.walk-chart[open]')
  await tap(free, aria('Remover marca'))
  await free.keyboard.press('Escape')
  await free.waitForSelector('.walk-chart', { hidden: true })
  assert.ok(await free.$('.free-walk'))
  assert.equal(await free.$eval('.walk-cruise', (el) => el.getAttribute('aria-pressed')), 'false')
  assert.equal(await free.$(guide), null)
  assert.deepEqual(errors, [])
  console.log('OK · Relevo, giro por toque, passo contínuo, chegada, interação e retomada da caminhada livre.')
} finally {
  await browser.close()
}
