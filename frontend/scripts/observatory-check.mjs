import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import puppeteer from 'puppeteer-core'

const base = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
const free = new URL('?modo=livre', base)
const captures = process.env.RETSU_CAPTURES
const dialog = 'dialog.star-chart[open]'
const trace = dialog + ' [data-trace-length]'
const discovery = dialog + ' .star-discovery'
const entry = '::-p-aria(Observatório[role="button"])'
const errors = []
const unlocked = { active: 'tsumugi', answers: { iwao: 0, setsuna: 1, tsumugi: 0 } }

function seedExpedition(page) {
  return page.evaluateOnNewDocument((save) => {
    if (!localStorage.getItem('retsu-gamebook-v1')) localStorage.setItem('retsu-gamebook-v1', JSON.stringify(save))
  }, unlocked)
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})

function observe(page) {
  page.setDefaultTimeout(30000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('response', (response) => {
    if (response.url().startsWith(base.href) && response.status() >= 400) {
      errors.push(response.status() + ' ' + response.url())
    }
  })
}

async function capture(page, name) {
  if (!captures) return
  await mkdir(captures, { recursive: true })
  await page.screenshot({ path: path.join(captures, name) })
}

async function activate(page, selector, touch = false) {
  const element = await page.waitForSelector(selector, { visible: true })
  if (touch) {
    await element.tap()
  } else {
    await element.focus()
    await page.keyboard.press('Enter')
  }
}

function selectChapter(page, id, touch) {
  return activate(page, dialog + ' [data-chart-id="' + id + '"]', touch)
}

function mark(page, index, touch) {
  return activate(page, dialog + ' [data-star-index="' + index + '"]', touch)
}

function waitForLength(page, length) {
  return page.waitForSelector(trace + '[data-trace-length="' + length + '"]')
}

async function finishTrace(page, touch = false) {
  const stars = await page.$$(dialog + ' [data-star-index]')
  assert.ok(stars.length >= 3, 'Mapa de estrelas incompleto')
  for (let i = 0; i < stars.length; i++) await mark(page, i, touch)
  const story = await page.waitForSelector(discovery, { visible: true })
  assert.ok((await story.evaluate((el) => el.textContent.trim())).length > 30, 'Faltou a revelação do traçado')
}

async function closeChart(page) {
  await page.keyboard.press('Escape')
  await page.waitForSelector(dialog, { hidden: true })
}

async function verifyDownload(page) {
  const folder = await mkdtemp(path.join(tmpdir(), 'retsu-observatorio-'))
  const client = await page.createCDPSession()
  try {
    await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: folder })
    await activate(page, dialog + ' ::-p-aria(Baixar carta celeste[role="link"])', true)
    let file
    for (let attempt = 0; attempt < 40 && !file; attempt++) {
      file = (await readdir(folder)).find((name) => name.endsWith('.svg'))
      if (!file) await wait(200)
    }
    assert.ok(file, 'O botão de download não gerou o arquivo SVG')
    const svg = await readFile(path.join(folder, file), 'utf8')
    const result = await page.evaluate((source) => {
      const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
      return {
        root: doc.documentElement.localName,
        shapes: doc.querySelectorAll('polyline[data-chart]').length,
        fragments: doc.querySelectorAll('polyline[data-lyana-fragment]').length,
        alignedStars: [...doc.querySelectorAll('polyline[data-lyana-fragment]')].flatMap((line) =>
          [...line.parentElement.querySelectorAll('circle > title')].map((title) => title.textContent)),
        caption: [...doc.querySelectorAll('text')].map((label) => label.textContent).join(' '),
      }
    }, svg)
    assert.equal(result.root, 'svg')
    assert.equal(result.shapes, 9, 'Carta exportada sem os nove desenhos')
    assert.equal(result.fragments, 9, 'Carta exportada sem a inscrição em nove traços')
    assert.equal(result.alignedStars.length, 50, 'O nome exportado precisa conter as 50 estrelas das nove cartas')
    assert.ok(result.alignedStars.every(Boolean), 'Uma estrela perdeu o nome na exportação')
    for (const name of ['Garça', 'Cântaro', 'Tear']) assert.ok(result.caption.includes(name), 'Carta sem ' + name)
    await rm(path.join(folder, file))
  } finally {
    await client.detach()
    // Non-recursive: only remove the directory when the verified file is gone.
    await rmdir(folder).catch((error) => {
      if (error.code !== 'ENOTEMPTY') throw error
    })
  }
}

try {
  const page = await browser.newPage()
  observe(page)
  await seedExpedition(page)
  await page.setViewport({ width: 1280, height: 800 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto(free.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('canvas', { visible: true, timeout: 60000 })
  await page.waitForFunction(() => !document.querySelector('.scene-loading'), { timeout: 60000 })
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await capture(page, 'observatorio-acesso.png')
  // The first camera shot and reduced-motion orientation are deterministic.
  // Aim at the turquoise lens, not the empty space between the bronze rings.
  const overview = await page.$('canvas')
  const viewport = await overview.boundingBox()
  await page.mouse.click(viewport.x + viewport.width * .632, viewport.y + viewport.height * .346)
  await page.waitForSelector(dialog, { visible: true, timeout: 5000 })
  await closeChart(page)
  await activate(page, '::-p-aria(Seguir a trilha de Lia[role="button"])')
  await activate(page, 'dialog.echo-atlas[open] ::-p-aria(Abrir observatório no mapa[role="button"])')
  await page.waitForSelector(dialog, { visible: true })
  assert.equal(await page.$('dialog.echo-atlas[open]'), null)
  await closeChart(page)
  await activate(page, '::-p-aria(Ativar som[role="button"])')
  await activate(page, entry)
  await page.waitForSelector(dialog, { visible: true })
  await page.keyboard.press('Tab')
  assert.ok(await page.$eval(dialog, (el) => el.contains(document.activeElement)), 'Tab saiu do observatório')
  await selectChapter(page, 'heron')
  await mark(page, 1)
  await waitForLength(page, 0)
  assert.match(await page.$eval(dialog + ' [role="status"]', (el) => el.textContent), /Cauda/)
  await mark(page, 0)
  await waitForLength(page, 1)
  await activate(page, dialog + ' ::-p-aria(Desfazer[role="button"])')
  await waitForLength(page, 0)
  await mark(page, 0)
  await mark(page, 1)
  await waitForLength(page, 2)
  await selectChapter(page, 'vessel')
  await waitForLength(page, 0)
  await selectChapter(page, 'heron')
  await waitForLength(page, 2)
  await capture(page, 'observatorio-desktop.png')
  await activate(page, dialog + ' ::-p-aria(Recomeçar[role="button"])')
  await waitForLength(page, 0)
  await finishTrace(page)
  assert.equal(await page.$(dialog + ' .star-coda'), null, 'Epílogo apareceu no primeiro traçado')
  await activate(page, dialog + ' ::-p-aria(Ver no céu 3D[role="button"])')
  await page.waitForSelector(dialog, { hidden: true })
  const skyCanvas = await page.waitForSelector('canvas', { visible: true })
  const frame = await skyCanvas.boundingBox()
  assert.ok(frame && frame.width > 100 && frame.height > 100, 'Céu 3D sem área de visualização')
  await page.waitForSelector('::-p-aria(Voltar à carta[role="button"])', { visible: true })
  await activate(page, '::-p-aria(Próxima estrela[role="button"])')
  assert.match(await page.$eval('.sky-stars p', (el) => el.textContent), /Peito/)
  await activate(page, '::-p-aria(Estrela anterior[role="button"])')
  assert.match(await page.$eval('.sky-stars p', (el) => el.textContent), /Cauda/)
  await capture(page, 'observatorio-ceu.png')
  await activate(page, '::-p-aria(Voltar à carta[role="button"])')
  await page.waitForSelector(discovery, { visible: true })
  assert.equal(await page.$eval(dialog + ' [data-chart-id="heron"]', (el) => el.getAttribute('aria-pressed')), 'true')
  await closeChart(page)
  console.log('OK · teclado, desfazer, recomeçar, primeira história e visita ao céu 3D com retorno à carta.')

  await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 1, isMobile: true, hasTouch: true })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => !document.querySelector('.scene-loading'), { timeout: 60000 })
  await activate(page, entry, true)
  await selectChapter(page, 'heron', true)
  await page.waitForSelector(discovery, { visible: true })
  await selectChapter(page, 'vessel', true)
  assert.equal(await page.$(discovery), null, 'A revelação anterior ficou visível ao trocar de carta')
  const fits = await page.$eval(dialog, (el) => {
    const box = el.getBoundingClientRect()
    return box.left >= -1 && box.right <= innerWidth + 1 && box.top >= -1 &&
      box.bottom <= innerHeight + 1 && el.scrollWidth <= el.clientWidth + 1
  })
  assert.ok(fits, 'A carta celeste ultrapassa a tela de 360px')
  await capture(page, 'observatorio-mobile.png')
  await finishTrace(page, true)
  assert.equal(await page.$(dialog + ' .star-coda'), null, 'Epílogo apareceu no segundo traçado')
  await activate(page, dialog + ' ::-p-aria(Ver no céu 3D[role="button"])', true)
  const skyNav = await page.waitForSelector('nav[aria-label="Constelações visíveis"]', { visible: true })
  assert.equal(await skyNav.$$eval('button', (buttons) => buttons.length), 2)
  await capture(page, 'observatorio-ceu-mobile.png')
  await activate(page, 'nav[aria-label="Constelações visíveis"] ::-p-aria(Garça[role="button"])', true)
  await activate(page, '::-p-aria(Voltar à carta[role="button"])', true)
  await page.waitForSelector(discovery, { visible: true })
  assert.equal(await page.$eval(dialog + ' [data-chart-id="heron"]', (el) => el.getAttribute('aria-pressed')), 'true')
  for (const id of ['loom', 'seed', 'pendulum', 'crescent', 'bolt', 'hammer', 'chain']) {
    await selectChapter(page, id, true)
    await finishTrace(page, true)
  }
  await activate(page, dialog + ' ::-p-aria(Revelar o nome[role="button"])', true)
  await page.waitForSelector(dialog + ' .star-coda', { visible: true })
  assert.equal(await page.$$eval('[data-lyana-fragment]', (parts) => parts.length), 9)
  assert.equal(await page.$eval('#inscription-title', (heading) => heading.textContent), 'LYANA')
  await capture(page, 'lyana-inscricao')
  await verifyDownload(page)
  await activate(page, dialog + ' ::-p-aria(Ver LYANA no céu 3D[role="button"])', true)
  await page.waitForSelector('.sky-view h2', { visible: true })
  assert.match(await page.$eval('.sky-view h2', (el) => el.textContent), /LYANA/)
  await capture(page, 'lyana-ceu')
  await activate(page, '::-p-aria(Voltar à carta[role="button"])', true)
  await page.waitForSelector(dialog + ' .star-coda', { visible: true })
  const shared = new URL(base)
  shared.searchParams.set('ceu', 'loom')
  await page.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(discovery, { visible: true })
  await activate(page, dialog + ' ::-p-aria(Sobrepor cartas[role="button"])', true)
  await page.waitForSelector(dialog + ' .star-coda', { visible: true })
  console.log('OK · toque, nove cartas, LYANA em nove traços, lente 3D, SVG e progresso após nova visita.')

  const guest = await browser.createBrowserContext()
  const reader = await guest.newPage()
  observe(reader)
  await seedExpedition(reader)
  await reader.evaluateOnNewDocument(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl' || type === 'webgl2') return null
      return getContext.call(this, type, ...args)
    }
  })
  await reader.goto(shared.href, { waitUntil: 'domcontentloaded' })
  await reader.waitForSelector(dialog, { visible: true })
  assert.equal(await reader.$eval(dialog + ' [data-chart-id="loom"]', (el) => el.getAttribute('aria-pressed')), 'true')
  await waitForLength(reader, 0)
  assert.equal(await reader.$(discovery), null, 'O link compartilhou o progresso de outro visitante')
  await finishTrace(reader)
  await guest.close()
  assert.deepEqual(errors, [])
  console.log('OK · link do Tear em um navegador sem WebGL, com progresso próprio.')
} finally {
  await browser.close()
}
