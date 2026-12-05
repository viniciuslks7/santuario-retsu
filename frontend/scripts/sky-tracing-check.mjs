import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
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
  page.on('console', (message) => {
    if (message.type() === 'error' && /THREE.WebGLProgram|shader error/i.test(message.text())) errors.add(message.text())
  })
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

async function clickStarOnCanvas(page, index, touch = false) {
  // Read the projected catalogue label, then send an actual browser pointer
  // to its star. The labels do not handle input. Only the WebGL ray can score.
  const handle = await page.waitForFunction(async (i) => {
    const mark = document.querySelector('[data-star-anchor="' + i + '"]')
    const panel = document.querySelector('.sky-trace')
    if (!mark || !panel) return false
    const previous = mark.getBoundingClientRect()
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const { x, y } = mark.getBoundingClientRect()
    if (!mark.isConnected || Math.hypot(x - previous.x, y - previous.y) > .3) return false
    const { bottom } = document.querySelector('.sky-bearing').getBoundingClientRect()
    const canvas = document.querySelector('.scene-viewport canvas')
    return y > bottom && y < panel.getBoundingClientRect().top && document.elementFromPoint(x, y) === canvas ? { x, y } : false
  }, {}, index)
  const { x, y } = await handle.jsonValue()
  await handle.dispose()
  if (touch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await progressInSky(page, index + 1)
}

async function capture(page, file) {
  if (!process.env.RETSU_CAPTURES) return
  await mkdir(process.env.RETSU_CAPTURES, { recursive: true })
  await page.screenshot({ path: path.join(process.env.RETSU_CAPTURES, file) })
}

async function measureLuminousName(page, fragments) {
  const image = await page.screenshot({ encoding: 'base64' })
  const strengths = await page.evaluate(async (encoded, fragments) => {
    const photo = new Image()
    photo.src = 'data:image/png;base64,' + encoded
    await photo.decode()
    const frame = document.createElement('canvas')
    frame.width = photo.width
    frame.height = photo.height
    const ctx = frame.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(photo, 0, 0)
    const pixels = ctx.getImageData(0, 0, frame.width, frame.height).data
    const top = Math.ceil(Math.max(...['.sky-back', '.sky-bearing'].map((selector) => document.querySelector(selector).getBoundingClientRect().bottom)))
    const bottom = Math.floor(document.querySelector('.sky-legend').getBoundingClientRect().top)
    const scale = Math.min(innerWidth * .94 / 436, (bottom - top) * .64 / 128, 2.35)
    const center = [innerWidth / 2, (top + bottom) / 2]
    function light(x, y) {
      const i = 4 * (frame.width * Math.round(y) + Math.round(x))
      return .2126 * pixels[i] + .7152 * pixels[i + 1] + .0722 * pixels[i + 2]
    }
    // Sample both the bright centreline and adjacent sky. This fails on a
    // headline, missing half-letter, hidden geometry or a blank WebGL canvas.
    return fragments.map(({ id, points }) => {
      const contrast = []
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i]
        const length = Math.hypot(bx - ax, by - ay), dx = (by - ay) / length, dy = (ax - bx) / length
        for (const t of [.28, .5, .72]) {
          const x = center[0] + (ax + (bx - ax) * t - 218) * scale
          const y = center[1] + (ay + (by - ay) * t - 64) * scale
          const line = Math.max(light(x, y), light(x + dx * .7, y + dy * .7), light(x - dx * .7, y - dy * .7))
          const sky = Math.min(light(x + dx * 6, y + dy * 6), light(x - dx * 6, y - dy * 6))
          contrast.push(line - sky)
        }
      }
      contrast.sort((a, b) => a - b)
      return { id, lowerQuartile: Math.round(contrast[Math.floor(contrast.length / 4)]) }
    })
  }, image, fragments)
  return strengths
}

async function verifyLuminousName(page, fragments, aligned = true) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const strengths = await measureLuminousName(page, fragments)
  for (const { id, lowerQuartile } of strengths) {
    if (aligned) assert.ok(lowerQuartile > 40, 'Traço físico ausente na inscrição: ' + id + ' (' + lowerQuartile + ')')
    else assert.ok(lowerQuartile < 30, 'O traço de ' + id + ' persistiu após separar as cartas.')
  }
}

async function survey(width, height) {
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    const touch = width < 1000
    await setup(page, touch)
    await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch })
    await page.goto(shared.href, { waitUntil: 'domcontentloaded' })
    await progressInChart(page, 0)
    const chapters = await page.$$eval(chart + ' [data-chart-id]', (buttons) => buttons.map((b) => b.dataset.chartId))
    assert.equal(chapters.length, 9)
    let total = 0
    for (const id of chapters) {
      await activate(page, chart + ' [data-chart-id="' + id + '"]', touch)
      const count = (await page.$$(chart + ' [data-star-index]')).length
      await enterSky(page, 0, touch)
      for (let i = 0; i < count; i++) {
        try {
          await clickStarOnCanvas(page, i, touch)
        } catch (cause) {
          await capture(page, 'falha-' + width + '-' + id + '-' + i + '.png')
          const diagnostic = await page.evaluate((index) => {
            const rect = document.querySelector('[data-star-anchor="' + index + '"]')?.getBoundingClientRect()
            const status = document.querySelector('.sky-trace [role=status]')?.textContent
            return { mark: rect?.toJSON(), surface: rect && document.elementFromPoint(rect.x, rect.y)?.tagName, status }
          }, i)
          throw new Error(width + ' × ' + height + ' · ' + id + '/' + i + ' · ' + JSON.stringify(diagnostic), { cause })
        }
        if (id === 'heron' && i === 2) await capture(page, 'ceu-tracado-' + width + '.png')
      }
      await activate(page, tracing + ' ' + aria('Ler a memória'), touch)
      await page.waitForSelector(chart + ' .star-discovery', { visible: true })
      total += count
    }
    assert.equal(total, 50)
    assert.deepEqual(await stored(page, completedKey), chapters)
    await activate(page, chart + ' ' + aria('Ver no céu 3D'), touch)
    await activate(page, '.sky-view ' + aria('Próxima estrela'), touch)
    const projected = await page.waitForSelector('[data-star-anchor="1"]')
    const { x, y } = await projected.evaluate((el) => {
      const { x, y } = el.getBoundingClientRect()
      return { x, y }
    })
    await activate(page, '.sky-view ' + aria('Estrela anterior'), touch)
    if (touch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    await page.waitForFunction(() => document.querySelector('.sky-stars p')?.textContent.includes('Argola'))
    await skyReturn(page)
    await activate(page, chart + ' ' + aria('Revelar o nome'), touch)
    const fragments = await page.$$eval('[data-lyana-fragment]', (shapes) => shapes.map((s) => ({
      id: s.dataset.lyanaFragment, points: Array.from(s.points, ({ x, y }) => [x, y]),
    })))
    assert.deepEqual(fragments.map((f) => f.id), chapters)
    assert.equal(fragments.reduce((n, f) => n + f.points.length, 0), 50)
    await activate(page, chart + ' ' + aria('Ver LYANA no céu 3D'), touch)
    await page.waitForSelector('.sky-view[data-inscription=true]', { visible: true })
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    await verifyLuminousName(page, fragments)
    await capture(page, 'ceu-lyana-' + width + '.png')
    await activate(page, '.sky-view ' + aria('Separar as cartas'), touch)
    await page.waitForFunction(() => document.querySelectorAll('.sky-plate-name').length === 9)
    await capture(page, 'ceu-nove-cartas-' + width + '.png')
    await verifyLuminousName(page, fragments, false)
    await activate(page, '.sky-view ' + aria('Alinhar as cartas'), touch)
    await page.waitForFunction(() => !document.querySelector('.sky-plate-name'))
    await verifyLuminousName(page, fragments)
    console.log(width + ' × ' + height + ' · 50 seleções diretamente no Canvas, nove traçados luminosos conferidos nos pixels de LYANA.')
    return fragments
  } finally { await context.close() }
}

async function animatedAlignment(fragments) {
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    await setup(page)
    await page.evaluateOnNewDocument((ids, completed) => {
      localStorage.setItem('retsu-motion-v1', 'play')
      localStorage.setItem('retsu-quality-v1', 'balanced')
      localStorage.setItem(completed, JSON.stringify(ids))
    }, fragments.map((f) => f.id), completedKey)
    await page.goto(shared.href, { waitUntil: 'domcontentloaded' })
    await activate(page, chart + ' ' + aria('Sobrepor cartas'))
    await activate(page, chart + ' ' + aria('Ver LYANA no céu 3D'))
    await page.waitForSelector('[data-reduced=false] .sky-view[data-inscription=true]')
    assert.ok((await measureLuminousName(page, fragments)).some((f) => f.lowerQuartile < 30), 'As cartas pularam o alinhamento animado.')
    const until = Date.now() + 45000
    while (Date.now() < until) {
      if ((await measureLuminousName(page, fragments)).every((f) => f.lowerQuartile > 40)) break
      await delay(280)
    }
    await verifyLuminousName(page, fragments)
    console.log('Movimento ativo · a imagem inicial das cartas converge para os nove traços luminosos de LYANA.')
  } finally { await context.close() }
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
  await clickStarOnCanvas(desktop, 0)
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
  await desktop.close()
  await mobile.close()
  let fragments
  for (const [width, height] of [[320, 568], [360, 740], [740, 360], [1280, 800]]) fragments = await survey(width, height)
  await animatedAlignment(fragments)
  assert.deepEqual([...errors], [])
} finally {
  await browser.close()
}
