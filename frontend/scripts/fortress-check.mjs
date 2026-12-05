import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'
import { PerspectiveCamera, Vector3 } from 'three'
import { FORTRESS_VIEWS } from '../src/components/scene/fortress/fortressViews.ts'

const site = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const errors = new Set()
const aria = (label) => '::-p-aria(' + label + '[role="button"])'
const progressKey = 'retsu-fortress-v1'
const panel = '.fortress-chapter'
const canvas = '.scene-viewport canvas'
const station = { threshold: [0, 2.84, -4.84], archive: [0, 1.93, -.69], heart: [0, 2.89, -2.83] }
const capturePath = process.env.RETSU_CAPTURES

async function prepare(page, mobile) {
  page.setDefaultTimeout(45000)
  const width = mobile ? 320 : Number(process.env.RETSU_WIDTH ?? 1280)
  const height = mobile ? 568 : Number(process.env.RETSU_HEIGHT ?? 800)
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', (error) => errors.add(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:')) errors.add(message.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400 && new URL(response.url()).origin === site.origin) errors.add(response.status() + ' ' + response.url())
  })
  await page.evaluateOnNewDocument((useLargeText) => {
    const answers = { iwao: 0, setsuna: 0, lara: 0, tsumugi: 0, raizo: 0, kyoya: 0, mizuki: 0, haruki: 0, ranmaru: 0, chosen: 1 }
    localStorage.setItem('retsu-gamebook-v1', JSON.stringify({ active: 'chosen', answers }))
    localStorage.setItem('retsu-quality-v1', 'balanced')
    if (useLargeText) localStorage.setItem('retsu-text-v1', 'large')

    // Read the view matrix the renderer uses. Movement and
    // interaction are delivered as browser input against the production page.
    const uniforms = new WeakMap()
    const gl = WebGL2RenderingContext.prototype
    const lookup = gl.getUniformLocation
    const update = gl.uniformMatrix4fv
    window.retsuFortressView = {}
    gl.getUniformLocation = function (program, name) {
      const location = lookup.call(this, program, name)
      if (location && name === 'viewMatrix') uniforms.set(location, name)
      return location
    }
    gl.uniformMatrix4fv = function (location, transpose, values, ...rest) {
      const matrix = uniforms.get(location)
      if (matrix && this.canvas.closest('.scene-viewport') && values.length >= 16) {
        const m = values
        window.retsuFortressView.pose = [
          -(m[0] * m[12] + m[1] * m[13] + m[2] * m[14]),
          -(m[4] * m[12] + m[5] * m[13] + m[6] * m[14]),
          -(m[8] * m[12] + m[9] * m[13] + m[10] * m[14]),
          m[2], m[6], m[10],
        ]
      }
      return update.call(this, location, transpose, values, ...rest)
    }
  }, mobile)
  await page.goto(site.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector(canvas, { visible: true })
  await page.waitForFunction(() => !document.querySelector('.scene-loading') && window.retsuFortressView.pose)
}

async function press(page, selector, mobile) {
  const element = await page.waitForSelector(selector, { visible: true })
  if (mobile) await element.tap()
  else { await element.focus(); await page.keyboard.press('Enter') }
}

async function settled(page, room, activated) {
  await page.waitForSelector(panel + '[data-room="' + room + '"][data-activated="' + activated + '"]', { visible: true })
  await page.waitForFunction(() => !document.querySelector('.scene-viewport > .fortress-scene-fallback'))
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
}

async function command(page, mobile, key, move, until) {
  if (!mobile) {
    await page.keyboard.down(key)
    try { await until() } finally { await page.keyboard.up(key) }
    return
  }
  const handle = await page.waitForSelector('[data-move="' + move + '"]', { visible: true })
  const { x, y, width, height } = await handle.boundingBox()
  const client = await page.createCDPSession()
  try {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }] })
    await until()
  } finally {
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await client.detach()
  }
}

const locate = (page) => page.waitForFunction(() =>
  document.querySelector('.free-walk-target [role="status"]')?.textContent === 'A passagem sob a Biblioteca')
const pose = (page) => page.evaluate(() => window.retsuFortressView.pose)
const saved = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), progressKey)

async function approach(page, mobile) {
  await press(page, aria('Continuar travessia'), mobile)
  await press(page, aria('Mapa'), mobile)
  await page.waitForSelector('dialog.expedition-map[open]')
  assert.equal(await page.$('.atlas-fortress-pin'), null, 'O mapa revelou a passagem antes da primeira visita')
  await press(page, aria('Fechar mapa'), mobile)
  await press(page, '.quest-sidepaths-toggle', mobile)
  await press(page, aria('Caminhar pelo santuário'), mobile)
  await page.waitForFunction(() => window.retsuFortressView.pose?.[2] > 29)
  await command(page, mobile, 'd', 'right', () => page.waitForFunction(() => window.retsuFortressView.pose?.[0] > 17))
  await command(page, mobile, 'w', 'forward', () => page.waitForFunction(() => window.retsuFortressView.pose?.[2] < -28))
  await command(page, mobile, 'd', 'right', () => page.waitForFunction(() => window.retsuFortressView.pose?.[0] > 36))
  await capture(page, 'fortaleza-no-horizonte-' + page.viewport().width + '.png')
  await command(page, mobile, 'w', 'forward', () => locate(page))
}

async function touchStation(page, room, mobile) {
  const { width, height } = page.viewport()
  const aspect = width / height
  const view = FORTRESS_VIEWS[room]
  const shortLandscape = aspect > 1 && height <= 544
  const camera = new PerspectiveCamera(view.fov + Math.max(0, .55 - aspect) * 48, aspect, .1, 600)
  camera.position.set(...view.position)
  camera.lookAt(...view.target)
  camera.setViewOffset(width, height, shortLandscape ? width * .14 : 0,
    shortLandscape ? 0 : height * (aspect < 1 ? .14 : .075), width, height)
  camera.updateMatrixWorld()
  const point = new Vector3(...station[room]).project(camera)
  const x = (1 + point.x) * width / 2
  const y = (1 - point.y) * height / 2
  const hit = await page.evaluate((x, y) => document.elementFromPoint(x, y)?.tagName, x, y)
  assert.equal(hit, 'CANVAS', room + ' obstruída em ' + x + ', ' + y)
  if (mobile) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await settled(page, room, true)
}

async function capture(page, file, artOnly = false) {
  if (!capturePath) return
  const cover = artOnly ? await page.addStyleTag({ content: panel + ' { visibility:hidden !important }' }) : null
  try { await page.screenshot({ path: path.join(capturePath, file) }) }
  finally { if (cover) await cover.evaluate((style) => style.remove()) }
}

async function enter(page, mobile) {
  if (mobile) await press(page, aria('Interagir'), true)
  else await page.keyboard.press('f')
}

try {
  if (capturePath) await mkdir(capturePath, { recursive: true })
  for (const mobile of [false, true]) {
    const context = await browser.createBrowserContext()
    const page = await context.newPage()
    try {
      await prepare(page, mobile)
      await approach(page, mobile)
      const before = await pose(page)
      const label = mobile ? '320' : String(page.viewport().width)
      await capture(page, 'passagem-' + label + '.png')
      await enter(page, mobile)
      await settled(page, 'threshold', false)
      assert.deepEqual(await saved(page), { discovered: true, opened: 0 })
      assert.equal(await page.$eval(panel + ' nav button:last-child', (button) => button.disabled), true)

      for (const [index, room] of Object.keys(station).entries()) {
        await settled(page, room, false)
        await page.waitForFunction((selector) => document.querySelector(selector + ' h1') === document.activeElement, {}, panel)
        await capture(page, room + '-' + label + '.png')
        if (!mobile && capturePath) await capture(page, 'art-' + room + '.png', true)
        await touchStation(page, room, mobile)
        assert.deepEqual(await saved(page), { discovered: true, opened: index + 1 })
        await capture(page, room + '-opened-' + label + '.png')
        if (!mobile && capturePath) await capture(page, 'art-' + room + '-opened.png', true)
        if (room !== 'heart') await press(page, '.fortress-action', mobile)
      }
      assert.match(await page.$eval(panel, (element) => element.textContent), /Carta da Soleira.*Lyana/)
      assert.ok(await page.$eval('.fortress-copy', (copy) => copy.scrollHeight <= copy.clientHeight + 1),
        'A carta ficou abaixo da dobra mesmo com o texto maior.')
      await press(page, '.fortress-action', mobile)
      await locate(page)
      for (const [index, axis] of (await pose(page)).entries()) {
        assert.ok(Math.abs(axis - before[index]) < .02, 'O retorno mudou a posição ou o olhar da caminhada')
      }
      await enter(page, mobile)
      await settled(page, 'heart', true)
      await press(page, panel + ' nav button:first-child', mobile)
      await settled(page, 'threshold', true)

      if (mobile) {
        await page.evaluate(() => document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
        await page.waitForSelector('.fortress-scene-fallback', { visible: true })
        await press(page, panel + ' nav button:last-child', true)
        await page.waitForSelector(panel + '[data-room="heart"][data-activated="true"]')
        await press(page, '.fortress-action', true)
      } else {
        await page.keyboard.press('Escape')
        await locate(page)
        await page.keyboard.press('Escape')
        await press(page, aria('Voltar à travessia'), false)
      }
      await press(page, aria('Caderneta'), mobile)
      await press(page, '::-p-aria(Atos[role="tab"])', mobile)
      await page.waitForFunction(() => [...document.querySelectorAll('dialog summary')].some((summary) => summary.textContent === 'Carta da Soleira'))
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false)
      if (!mobile) {
        await press(page, aria('Fechar caderneta'), false)
        await press(page, aria('Mapa'), false)
        await page.waitForSelector('.atlas-fortress-pin[data-solved="true"]')
        assert.equal(await page.$('.atlas-fortress-pin .atlas-discovery'), null)
        await press(page, '.atlas-fortress-pin', false)
        await page.waitForFunction(() => window.retsuFortressView.pose?.[0] > 35 && window.retsuFortressView.pose?.[2] < -28)
        await command(page, false, 'w', 'forward', () => locate(page))
        await page.keyboard.press('f')
        await settled(page, 'heart', true)
        await page.keyboard.press('Escape')
        await locate(page)
        await page.keyboard.press('Escape')
      }
      console.log('OK · ' + label + ' px, entrada pela areia, três mecanismos no Canvas, retorno ao mesmo ponto e Carta da Soleira na caderneta.')
    } catch (error) {
      if (errors.size) console.error([...errors])
      await capture(page, 'falha-' + (mobile ? 'movel' : 'desktop') + '.png')
      throw error
    } finally { await context.close() }
  }
  assert.deepEqual([...errors], [])
} finally {
  await browser.close()
}
