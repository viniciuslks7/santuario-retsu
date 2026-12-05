import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import puppeteer from 'puppeteer-core'

const base = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const captures = process.env.RETSU_CAPTURES
if (captures) await mkdir(captures, { recursive: true })
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const page = await browser.newPage()
page.setDefaultTimeout(30000)
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('response', (response) => {
  if (response.status() >= 400 && response.url().startsWith(base)) {
    errors.push(`${response.status()} ${response.url()}`)
  }
})

const dialog = 'dialog.echo-journal[open]'
const answers = `${dialog} .echo-answers button`
const placePanel = '.location-panel[aria-hidden="false"]'
const solved = () => page.evaluate(() => JSON.parse(localStorage.getItem('retsu-echoes-v1') ?? '[]'))

async function load(place) {
  const url = new URL(base)
  url.searchParams.set('modo', 'livre')
  if (place) url.searchParams.set('place', place)
  await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('canvas', { visible: true, timeout: 60000 })
  await page.waitForFunction(() => !document.querySelector('.scene-loading'), { timeout: 60000 })
}

async function openEcho(id, mobile = false) {
  const trigger = await page.waitForSelector(`${placePanel} [data-echo="${id}"]`, { visible: true })
  if (mobile) await trigger.tap()
  else {
    await trigger.focus()
    await page.keyboard.press('Enter')
  }
  await page.waitForSelector(dialog, { visible: true })
}

async function pick(answer, mobile = false) {
  const buttons = await page.$$(answers)
  const labels = await Promise.all(buttons.map((button) => button.evaluate((el) => el.textContent)))
  const choice = buttons[labels.findIndex((label) => label.includes(answer))]
  assert.ok(choice, `Resposta ausente: ${answer} (opções: ${labels.join(', ')})`)
  if (mobile) await choice.tap()
  else {
    await choice.focus()
    await page.keyboard.press('Enter')
  }
  await page.waitForSelector(`${dialog} .echo-solution`, { visible: true })
}

async function closeEcho() {
  await page.keyboard.press('Escape')
  await page.waitForSelector(dialog, { hidden: true })
}

try {
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.setViewport({ width: 1280, height: 800 })
  await load()
  await page.click('::-p-aria(Mapa dos ecos[role="button"])')
  const trip = await page.waitForSelector('dialog[open] ::-p-aria(Viajar para Os Portões da Última Vigília[role="button"])')
  await trip.focus()
  await page.keyboard.press('Enter')
  await openEcho('gate')
  assert.ok(await page.$eval(dialog, (el) => el.contains(document.activeElement)), 'Foco fora do enigma')
  await page.keyboard.press('Tab')
  assert.ok(await page.$eval(dialog, (el) => el.contains(document.activeElement)), 'Tab saiu do enigma')
  await closeEcho()
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-echo')), 'gate')
  console.log('OK · viagem pelo mapa e retorno do foco ao acionador do enigma.')
  // The gate shot centers the arch. Its suspended bell hangs just above center.
  const canvas = await page.$('canvas')
  // The place panel can accept keyboard input before the canvas shrinks beside it.
  // Measure the bell only after both the layout and the renderer use the new frame.
  await page.waitForFunction(() => {
    const el = document.querySelector('main[data-inspecting=true] .scene-viewport canvas')
    const panel = document.querySelector('.location-panel[aria-hidden=false]')
    if (!el || !panel) return false
    const rect = el.getBoundingClientRect()
    return rect.height > 0 && rect.right <= panel.getBoundingClientRect().left + 1 &&
      Math.abs(el.width / el.height - rect.width / rect.height) < .005
  })
  const box = await canvas.boundingBox()
  const bell = { x: box.x + box.width * .5, y: box.y + box.height * .44 }
  await page.mouse.move(bell.x, bell.y)
  await page.waitForSelector('::-p-text(Ouvir o sino do portão)', { visible: true })
  await page.mouse.click(bell.x, bell.y)
  await page.waitForSelector(`${dialog}[data-place="gate"]`, { visible: true })

  const wrong = await page.waitForSelector(answers)
  assert.ok(!(await wrong.evaluate((el) => el.textContent)).includes('Soltar o pano da alça'))
  await wrong.focus()
  await page.keyboard.press('Enter')
  await page.waitForFunction((s) => Boolean(document.querySelector(s)?.textContent.trim()), {}, `${dialog} .echo-feedback[role="status"]`)
  assert.deepEqual(await solved(), [], 'Tentativa incorreta alterou o progresso')
  await pick('Soltar o pano da alça')
  assert.deepEqual(await solved(), ['gate'])
  assert.equal(await page.$(`${dialog} .echo-epilogue`), null, 'Epílogo disponível após um local')
  console.log('OK · sino selecionado na cena 3D; dica e resolução do primeiro enigma.')

  // Load a new document to prove that progress comes back after a visit.
  await page.setViewport({ width: 360, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  await load('gate')
  await openEcho('gate', true)
  await page.waitForSelector(`${dialog} .echo-solution`)
  assert.equal(await page.$(answers), null, 'O enigma restaurado pediu a resposta outra vez')
  assert.deepEqual(await solved(), ['gate'])
  await page.tap(`${dialog} .echo-travel`)
  await openEcho('archive', true)
  const fits = await page.$eval(dialog, (el) => {
    const rect = el.getBoundingClientRect()
    return rect.left >= 0 && rect.right <= innerWidth + 1 && rect.top >= 0 &&
      rect.bottom <= innerHeight + 1 && el.scrollWidth <= el.clientWidth + 1
  })
  assert.ok(fits, 'O diálogo ultrapassa a tela do celular')
  if (captures) await page.screenshot({ path: `${captures}/echo-mobile.png` })
  await pick('A folha sem título', true)
  assert.equal(await page.$(`${dialog} .echo-epilogue`), null, 'Epílogo disponível após dois locais')
  await page.tap(`${dialog} .echo-travel`)
  await openEcho('oasis', true)
  await pick('O canteiro junto à cisterna', true)
  await page.waitForSelector(`${dialog} .echo-epilogue`, { visible: true })
  assert.deepEqual((await solved()).sort(), ['archive', 'gate', 'oasis'])
  await load('oasis')
  await openEcho('oasis', true)
  await page.waitForSelector(`${dialog} .echo-epilogue`, { visible: true })
  await closeEcho()
  await page.setViewport({ width: 320, height: 568, isMobile: true, hasTouch: true, deviceScaleFactor: 1 })
  await page.tap('::-p-aria(Mapa dos ecos[role="button"])')
  const atlas = await page.waitForSelector('dialog.echo-atlas[open]', { visible: true })
  assert.match(await atlas.evaluate((el) => el.textContent), /3 de 3 ecos recuperados/)
  assert.ok(await atlas.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), 'Mapa excede a largura de 320px')
  if (captures) await page.screenshot({ path: `${captures}/map-mobile.png` })
  await page.tap('dialog.echo-atlas[open] ::-p-aria(Viajar para O Arquivo das Vozes[role="button"])')
  await page.waitForSelector(`${placePanel} [data-echo="archive"]`)

  // A new visitor can read the shared clue without starting the 3D renderer.
  const guest = await browser.createBrowserContext()
  const reader = await guest.newPage()
  reader.on('pageerror', (error) => errors.push(error.message))
  await reader.evaluateOnNewDocument(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl' || kind === 'webgl2' ? null : getContext.call(this, kind, ...args)
    }
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: async () => { throw new Error('Clipboard unavailable') },
    } })
  })
  const directUrl = new URL(base)
  directUrl.searchParams.set('eco', 'archive')
  await reader.goto(directUrl.href, { waitUntil: 'domcontentloaded' })
  await reader.waitForSelector(`${dialog}[data-place="archive"] .echo-answers`, { visible: true })
  await reader.click(`${dialog} .echo-permalink button`)
  const address = await reader.waitForSelector(`${dialog} input[readonly]`, { visible: true })
  assert.equal(await address.evaluate((el) => el.value), directUrl.href)
  await reader.keyboard.press('Escape')
  await reader.waitForSelector(`${placePanel} [data-echo="archive"]`)
  await guest.close()
  assert.deepEqual(errors, [])
  console.log('OK · três ecos, epílogo, persistência, toque em 360 × 740, mapa em 320 × 568 e link direto sem WebGL.')
} finally {
  await browser.close()
}
