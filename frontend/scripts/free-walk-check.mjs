import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import puppeteer from 'puppeteer-core'

const base = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
const errors = []
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const selected = {
  active: 'chosen',
  answers: { iwao: 0, setsuna: 0, lara: 0, tsumugi: 0, raizo: 0, kyoya: 0, mizuki: 0, haruki: 0, ranmaru: 0, chosen: 1 },
}
const aria = (name) => `::-p-aria(${name}[role="button"])`

async function prepare(page, mobile = false) {
  page.setDefaultTimeout(45000)
  await page.setViewport(mobile
    ? { width: 320, height: 568, deviceScaleFactor: 1, isMobile: true, hasTouch: true }
    : { width: 1280, height: 800, deviceScaleFactor: 1 })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.evaluateOnNewDocument((progress) => {
    localStorage.setItem('retsu-gamebook-v1', JSON.stringify(progress))
    const calls = { read: [], stops: 0 }
    window.retsuSpeechCheck = calls
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        addEventListener() {}, removeEventListener() {}, cancel() { calls.stops++ },
        getVoices() {
          return [
            { lang: 'pt-BR', name: 'Voz externa', default: true, localService: false },
            { lang: 'pt-BR', name: 'Voz local portuguesa', default: false, localService: true },
          ]
        },
        speak(line) {
          calls.read.push({ text: line.text, voice: line.voice.name })
        },
      },
    })
  }, selected)
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(base.href)) errors.push(response.status() + ' ' + response.url())
  })
  await page.goto(base.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('canvas', { visible: true, timeout: 65000 })
  await page.waitForFunction(() => !document.querySelector('.scene-loading'), { timeout: 65000 })
}

async function click(page, name, touch = false) {
  const button = await page.waitForSelector(aria(name), { visible: true })
  if (touch) await button.tap()
  else { await button.focus(); await page.keyboard.press('Enter') }
}

async function sameRegion(page, text) {
  await page.waitForFunction((name) => document.querySelector('.free-walk-target [role="status"]')?.textContent.includes(name), {}, text)
}

async function heading(page, expected) {
  await page.waitForFunction((name) => document.querySelector('.free-walk-compass')?.textContent === name, {}, expected)
}

async function download(page) {
  const folder = await mkdtemp(path.join(tmpdir(), 'retsu-cena-'))
  const client = await page.createCDPSession()
  try {
    await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: folder })
    await click(page, 'Guardar imagem')
    let file
    for (let attempt = 0; attempt < 50 && !file; attempt++) {
      file = (await readdir(folder)).find((name) => name.endsWith('.png'))
      if (!file) await wait(200)
    }
    assert.ok(file, 'A vista panorâmica não gerou o PNG')
    const png = await readFile(path.join(folder, file))
    assert.equal(png.subarray(1, 4).toString(), 'PNG')
    assert.ok(png.length > 35000, 'A captura PNG está vazia')
    assert.ok(png.readUInt32BE(16) >= 1280)
    assert.ok(png.readUInt32BE(20) >= 800)
    await rm(path.join(folder, file))
  } finally {
    await client.detach()
    await rmdir(folder).catch((error) => { if (error.code !== 'ENOTEMPTY') throw error })
  }
}

try {
  const page = await browser.newPage()
  await prepare(page)
  await click(page, 'Continuar travessia')
  await click(page, 'Ouvir a cena')
  const speech = await page.evaluate(() => window.retsuSpeechCheck.read)
  assert.equal(speech[0].voice, 'Voz local portuguesa')
  assert.match(speech[0].text, /Chosen/)
  await click(page, 'Parar leitura')
  assert.equal(await page.evaluate(() => window.retsuSpeechCheck.stops), 1)

  await page.click('.quest-sidepaths-toggle')
  await click(page, 'Observar A Sem-Nome em 3D')
  const sample = { x: 455, y: 160, width: 370, height: 243 }
  const weapon = await page.screenshot({ clip: sample })
  await page.mouse.move(650, 235)
  await page.mouse.down()
  await page.mouse.move(768, 264, { steps: 6 })
  await page.mouse.up()
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  assert.notDeepEqual(await page.screenshot({ clip: sample }), weapon, 'O arraste não girou a arma')
  await click(page, 'Aproximar')
  await click(page, 'Voltar ao encontro')

  await click(page, 'Opções')
  await click(page, 'Ver cenário sem interface')
  await page.waitForSelector('main[data-panorama="true"]', { visible: true })
  await download(page)
  await page.keyboard.press('Escape')
  await page.waitForSelector('main[data-panorama="false"]', { visible: true })

  await page.click('.quest-sidepaths-toggle')
  await click(page, 'Caminhar pelo santuário')
  await page.waitForSelector('.free-walk', { visible: true })
  assert.match(await page.$eval('.free-walk-target p', (el) => el.textContent), /Aproxime-se/)
  await page.mouse.move(540, 350)
  await page.mouse.move(690, 350, { steps: 6 })
  await heading(page, 'NE')
  await page.mouse.move(540, 350, { steps: 6 })
  await heading(page, 'N')
  await page.keyboard.down('w')
  await sameRegion(page, 'Portões da Última Vigília')
  await page.keyboard.up('w')
  await page.mouse.move(650, 350, { steps: 5 })
  await heading(page, 'NE')
  await page.keyboard.press('f')
  await page.waitForSelector('.location-panel[aria-hidden="false"]', { visible: true })
  assert.match(await page.$eval('.location-panel h2', (el) => el.textContent), /Última Vigília/)
  await click(page, 'Voltar à caminhada')
  await sameRegion(page, 'Portões da Última Vigília')
  await heading(page, 'NE')
  await page.keyboard.press('f')
  await page.waitForSelector('.location-panel[aria-hidden="false"]', { visible: true })
  await page.keyboard.press('Escape')
  await sameRegion(page, 'Portões da Última Vigília')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.free-walk', { hidden: true })
  console.log('OK · Narração, arma em 3D, PNG, olhar com mouse livre, F e retorno ao mesmo lugar e direção.')
  await page.close()

  const guest = await browser.createBrowserContext()
  const mobile = await guest.newPage()
  await prepare(mobile, true)
  await click(mobile, 'Continuar travessia', true)
  await mobile.tap('.quest-sidepaths-toggle')
  await click(mobile, 'Caminhar pelo santuário', true)
  const step = await mobile.waitForSelector('[data-move="forward"]', { visible: true })
  const { x, y, width, height } = await step.boundingBox()
  const client = await mobile.createCDPSession()
  try {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 70, y: 200 }] })
    for (const x of [95, 120, 145, 170, 195]) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 200 }] })
    }
    await heading(mobile, 'NE')
    for (const x of [170, 145, 120, 95, 70]) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: 200 }] })
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await heading(mobile, 'N')
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x + width / 2, y: y + height / 2 }] })
    await sameRegion(mobile, 'Portões da Última Vigília')
  } finally {
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await client.detach()
  }
  await click(mobile, 'Interagir', true)
  await mobile.waitForSelector('.location-panel[aria-hidden="false"]', { visible: true })
  await click(mobile, 'Voltar à caminhada', true)
  await sameRegion(mobile, 'Portões da Última Vigília')
  assert.deepEqual(errors, [])
  console.log('OK · Olhar com um dedo, andar, interagir e retomar por toque a 320 × 568.')
} finally {
  await browser.close()
}
