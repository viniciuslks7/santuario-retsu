import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
base.search = ''
base.hash = ''
if (!base.pathname.endsWith('/')) base.pathname += '/'

const originalKey = 'retsu-gamebook-v1'
const indexKey = 'retsu-save-index-v1'
const textKey = 'retsu-text-v1'
const shelf = 'dialog.expedition-saves[open]'
const errors = new Set()
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})

const aria = (name, role = 'button') => `::-p-aria(${name}[role="${role}"])`
const read = (page, key) => page.evaluate((name) => localStorage.getItem(name), key)
const saved = async (page, key) => JSON.parse(await read(page, key) ?? 'null')
const sameOrigin = (url) => new URL(url).origin === base.origin

async function setup(page, touch) {
  page.setDefaultTimeout(25000)
  await page.setViewport(touch
    ? { width: 320, height: 568, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
    : { width: 1280, height: 800 })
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
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl' || type === 'webgl2' ? null : original.call(this, type, ...args)
    }
  })
}

async function activate(page, selector, touch = false) {
  await page.bringToFront()
  const button = await page.waitForSelector(selector, { visible: true })
  if (touch) await button.tap()
  else {
    await button.focus()
    await page.keyboard.press('Enter')
  }
}

async function meet(page, id) {
  const chapter = '.quest[data-chapter="' + id + '"]'
  await page.waitForSelector(chapter + ' .quest-scroll')
  await page.waitForFunction((selector, name) => {
    const portrait = document.querySelector(selector + ' .quest-portrait img')
    return portrait?.complete && portrait.naturalWidth > 0 && new URL(portrait.currentSrc).pathname.endsWith('/' + name + '.webp')
  }, {}, chapter, id)
}

async function openShelf(page, inChapter = false) {
  if (inChapter) await activate(page, aria('Opções'), true)
  await activate(page, aria(inChapter ? 'Partidas salvas' : 'Escolher partida'), true)
  await page.waitForSelector(shelf, { visible: true })
}

async function changeSave(page, selector) {
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
    activate(page, selector, true),
  ])
  assert.equal(page.url(), base.href)
  await page.waitForSelector('.quest-opening .quest-primary', { visible: true })
}

try {
  const mobile = await browser.newPage()
  await setup(mobile, true)
  const shared = new URL(base)
  shared.searchParams.set('tod', '0')
  shared.hash = 'entrada'
  await mobile.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await activate(mobile, aria('Opções'), true)
  await activate(mobile, aria('Texto maior', 'checkbox'), true)
  assert.equal(await read(mobile, textKey), 'large')
  await activate(mobile, aria('Opções'), true)
  await activate(mobile, aria('Chegar aos portões'), true)
  await meet(mobile, 'iwao')
  await activate(mobile, '[data-answer="0"]', true)
  assert.deepEqual((await saved(mobile, originalKey)).answers, { iwao: 0 })

  // This tab loaded the first run before the other tab creates a new one.
  const originalTab = await browser.newPage()
  await setup(originalTab, false)
  await originalTab.goto(base.href, { waitUntil: 'domcontentloaded' })
  await activate(originalTab, aria('Continuar travessia'))
  await meet(originalTab, 'iwao')

  await openShelf(mobile, true)
  assert.equal(await mobile.$eval(shelf + ' [aria-current="true"]', (row) => row.dataset.saveId), 'main')
  assert.equal(await mobile.$(shelf + ' [data-save-id="main"] .save-open'), null)
  await changeSave(mobile, shelf + ' .save-new')

  const second = (await saved(mobile, indexKey)).active
  assert.match(second, /^run-/)
  const secondKey = 'retsu-slot-v1/' + second + '/' + originalKey
  assert.equal(await read(mobile, secondKey), null)
  assert.equal(await read(mobile, textKey), 'large')
  assert.equal(await mobile.$eval('main.experience-shell', (main) => main.dataset.largeText), 'true')
  assert.equal(await read(mobile, 'retsu-slot-v1/' + second + '/' + textKey), null)

  await activate(mobile, aria('Chegar aos portões'), true)
  await meet(mobile, 'iwao')
  await activate(mobile, '[data-answer="1"]', true)
  assert.deepEqual((await saved(mobile, secondKey)).answers, { iwao: 1 })
  assert.deepEqual((await saved(mobile, originalKey)).answers, { iwao: 0 })

  await activate(originalTab, '[data-next="setsuna"]')
  await meet(originalTab, 'setsuna')
  await activate(originalTab, '[data-answer="0"]')
  assert.deepEqual((await saved(originalTab, originalKey)).answers, { iwao: 0, setsuna: 0 })
  assert.deepEqual((await saved(originalTab, secondKey)).answers, { iwao: 1 })
  await originalTab.reload({ waitUntil: 'domcontentloaded' })
  await activate(originalTab, aria('Continuar travessia'))
  await meet(originalTab, 'setsuna')

  await activate(mobile, aria('Opções'), true)
  await activate(mobile, aria('Texto maior', 'checkbox'), true)
  assert.equal(await read(mobile, textKey), 'regular')
  await activate(mobile, aria('Partidas salvas'), true)
  await mobile.waitForSelector(shelf, { visible: true })
  assert.match(await mobile.$eval(shelf + ' [data-save-id="main"]', (row) => row.textContent), /2 de 9 lembranças/)
  assert.match(await mobile.$eval(shelf + ' [aria-current="true"]', (row) => row.textContent), /1 de 9 lembranças/)
  assert.ok(await mobile.$eval(shelf, (dialog) => dialog.scrollWidth <= dialog.clientWidth && dialog.clientWidth <= innerWidth))
  await changeSave(mobile, shelf + ' [data-save-id="main"] .save-open')
  assert.equal((await saved(mobile, indexKey)).active, 'main')
  assert.equal(await mobile.$eval('main.experience-shell', (main) => main.dataset.largeText), 'false')
  await activate(mobile, aria('Continuar travessia'), true)
  await meet(mobile, 'setsuna')
  await mobile.waitForSelector('.quest-keepsake')
  assert.deepEqual((await saved(mobile, secondKey)).answers, { iwao: 1 })
  assert.deepEqual([...errors], [])
  console.log('Estante OK · toque em 320 px, partidas isoladas em duas abas, retomada e tamanho de texto compartilhado.')
} finally {
  await browser.close()
}
