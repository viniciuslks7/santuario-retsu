import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const base = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
const captures = process.env.RETSU_CAPTURES
const saveKey = 'retsu-gamebook-v1'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const errors = []

async function setUp(page, viewport) {
  page.setDefaultTimeout(35000)
  await page.setViewport(viewport)
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('response', (response) => {
    if (response.url().startsWith(base.href) && response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
}

async function snap(page, name) {
  if (!captures) return
  await mkdir(captures, { recursive: true })
  await page.screenshot({ path: path.join(captures, name + '.png') })
}

async function activate(page, selector, tap = false) {
  const button = await page.waitForSelector(selector, { visible: true })
  if (tap) await button.tap()
  else { await button.focus(); await page.keyboard.press('Enter') }
}

async function see(page, id) {
  await page.waitForSelector('.quest[data-chapter="' + id + '"]')
  await page.waitForFunction((expected) => {
    const portrait = document.querySelector('.quest-portrait img')
    return portrait?.complete && portrait.naturalHeight > 200 && new URL(portrait.currentSrc).pathname.endsWith('/' + expected + '.webp')
  }, {}, id)
}

const answer = (page, index = 0, tap = false) => activate(page, '[data-answer="' + index + '"]', tap)
async function openMap(page, tap = false) {
  await activate(page, '::-p-aria(Mapa[role="button"])', tap)
  await page.waitForSelector('dialog.expedition-map[open]', { visible: true })
}
const next = (page, id, tap = false) => activate(page, '[data-next="' + id + '"]', tap)
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), saveKey)
const chart = 'dialog.star-chart[open]'

try {
  const page = await browser.newPage()
  await setUp(page, { width: 1280, height: 800 })
  const shared = new URL('?ceu=loom', base)
  await page.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.quest-invitation')
  assert.equal(await page.$(chart), null)
  await page.goto(base.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.quest-opening h1')
  await page.waitForSelector('canvas', { visible: true })
  await page.waitForFunction(() => !document.querySelector('.scene-loading'))
  await snap(page, 'travessia-abertura')
  await activate(page, '::-p-aria(Chegar aos portões[role="button"])')
  await see(page, 'iwao')
  await openMap(page)
  assert.equal(await page.$eval('.quest-map-sky', (button) => button.disabled), true)
  await page.waitForSelector('dialog.expedition-map [data-meet="iwao"]')
  assert.equal(await page.$('dialog.expedition-map [data-meet="setsuna"]'), null)
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog.expedition-map', { hidden: true })
  await snap(page, 'travessia-iwao')
  await (await page.waitForSelector('[data-answer="0"]')).focus()
  await page.keyboard.press('a')
  await page.waitForSelector('.quest-keepsake')
  assert.match(await page.$eval('.quest-keepsake', (el) => el.textContent), /Registro da vigília/)
  await activate(page, '.quest-sidepaths-toggle')
  await activate(page, '::-p-aria(Observar Pilar de Ferro em 3D[role="button"])')
  await activate(page, '::-p-aria(Girar arma[role="button"])')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.quest-weapon-view', { hidden: true })
  await next(page, 'setsuna')
  await see(page, 'setsuna')
  await answer(page)
  assert.equal(await page.$('.quest-sky-entry'), null)
  await next(page, 'tsumugi')
  await see(page, 'tsumugi')
  await answer(page)
  await openMap(page)
  assert.equal(await page.$eval('.quest-map-sky', (button) => button.disabled), false)
  await snap(page, 'travessia-mapa')
  await activate(page, '.quest-map-sky')
  await page.waitForSelector('.quest-platform')
  await openMap(page)
  assert.match(await page.$eval('.atlas-header p', (el) => el.textContent), /Observatório/)
  assert.equal(await page.$$eval('[data-meet] small', (nodes) => nodes.some((el) => el.textContent === 'Você está aqui')), false)
  await page.keyboard.press('Escape')
  await page.waitForSelector('dialog.expedition-map', { hidden: true })
  await activate(page, '::-p-aria(Abrir a carta celeste[role="button"])')
  await page.waitForSelector(chart, { visible: true })
  await page.keyboard.press('Escape')
  await activate(page, '::-p-aria(Voltar à travessia[role="button"])')
  assert.equal(Object.keys((await saved(page)).answers).length, 3)
  const seen = ['iwao', 'setsuna', 'tsumugi']
  for (let i = 0; i < 7; i++) {
    const button = await page.waitForSelector('[data-next]')
    const id = await button.evaluate((el) => el.dataset.next)
    assert.ok(!seen.includes(id), 'Rota recomendada repetiu ' + id)
    seen.push(id)
    if (id === 'chosen') assert.equal(seen.length, 10)
    await next(page, id)
    await see(page, id)
    await answer(page, id === 'chosen' ? 1 : 0)
  }
  await activate(page, '.quest-sidepaths-toggle')
  await page.waitForSelector('::-p-aria(Exploração livre[role="button"])')
  assert.match(await page.$eval('.quest-speech', (el) => el.textContent), /porta aberta/)
  await snap(page, 'travessia-final')
  assert.equal(await page.$eval('.quest-next-action button', (button) => button.dataset.enterTrial), 'belfry')
  await openMap(page)
  assert.match(await page.$eval('.atlas-log h3', (el) => el.textContent), /Portões/)
  await activate(page, '[data-meet="iwao"]')
  await see(page, 'iwao')
  await activate(page, '::-p-aria(Retomar a travessia com Chosen[role="button"])')
  await see(page, 'chosen')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await activate(page, '::-p-aria(Continuar travessia[role="button"])')
  await see(page, 'chosen')
  assert.equal((await saved(page)).answers.chosen, 1)
  await page.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(chart, { visible: true })
  assert.equal(await page.$eval('[data-chart-id="loom"]', (el) => el.getAttribute('aria-pressed')), 'true')
  await page.keyboard.press('Escape')
  await activate(page, '::-p-aria(Continuar travessia[role="button"])')
  await see(page, 'chosen')
  console.log('OK · trava no link, nove lembranças, Décima Irmã, passeio pelo mapa, armas, dez retratos e retomada após recarregar.')

  const guest = await browser.createBrowserContext()
  const mobile = await guest.newPage()
  await setUp(mobile, { width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  await mobile.evaluateOnNewDocument(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/.test(type) ? null : original.call(this, type, ...args)
    }
  })
  await mobile.goto(base.href, { waitUntil: 'domcontentloaded' })
  await activate(mobile, '::-p-aria(Chegar aos portões[role="button"])', true)
  await see(mobile, 'iwao')
  assert.match(await mobile.$eval('.quest-scene-fallback', (el) => getComputedStyle(el).backgroundImage), /\/stages\/region-gate\.webp/)
  await answer(mobile, 1, true)
  assert.match(await mobile.$eval('.quest-keepsake', (el) => el.textContent), /Nó da cisterna/)
  await snap(mobile, 'travessia-proximo-passo-mobile')
  await openMap(mobile, true)
  assert.match(await mobile.$eval('.atlas-story', (el) => el.textContent), /História principalSeguir até Mizuki/)
  await activate(mobile, '.atlas-story button', true)
  await mobile.waitForSelector('dialog.expedition-map', { hidden: true })
  await see(mobile, 'mizuki')
  assert.match(await mobile.$eval('.quest-scene-fallback', (el) => getComputedStyle(el).backgroundImage), /\/stages\/region-oasis\.webp/)
  await snap(mobile, 'travessia-mobile')
  await openMap(mobile, true)
  assert.ok(await mobile.$eval('dialog.expedition-map', (el) => {
    const { left, right, top, bottom } = el.getBoundingClientRect()
    return left >= 0 && right <= innerWidth && top >= 0 && bottom <= innerHeight
  }))
  await activate(mobile, '::-p-aria(Fechar mapa[role="button"])', true)
  await answer(mobile, 0, true)
  await next(mobile, 'haruki', true)
  await see(mobile, 'haruki')
  await answer(mobile, 0, true)
  const skyTop = () => mobile.$eval('.quest-sky-entry', (el) => el.getBoundingClientRect().top)
  const beforeExtras = await skyTop()
  await activate(mobile, '.quest-sidepaths-toggle', true)
  assert.ok(Math.abs(await skyTop() - beforeExtras) < 2, 'O atalho do céu mudou de lugar quando o pergaminho encolheu')
  await activate(mobile, '.quest-sidepaths-toggle', true)
  await activate(mobile, '.quest-sky-entry', true)
  await mobile.waitForSelector('.quest-platform', { visible: true })
  assert.match(await mobile.$eval('.quest-scene-fallback', (el) => getComputedStyle(el).backgroundImage), /\/stages\/region-observatory\.webp/)
  await activate(mobile, '::-p-aria(Abrir a carta celeste[role="button"])', true)
  await mobile.waitForSelector(chart, { visible: true })
  assert.equal(await mobile.$('canvas'), null)
  assert.deepEqual(errors, [])
  console.log('OK · escolha alternativa leva aos Jardins, toque em 360 px e cartas disponíveis sem WebGL.')
} finally {
  await browser.close()
}
