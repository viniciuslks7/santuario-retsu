import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const base = new URL(process.env.RETSU_URL ?? 'http://127.0.0.1:5173/')
const captures = process.env.RETSU_CAPTURES
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const errors = []
const trialSave = 'retsu-investigations-v1'
const journeySave = 'retsu-gamebook-v1'
const trialTargets = { belfry: [2, 0, 1], palimpsest: [0, 2, 1], cistern: [1, 0, 2] }
const constellations = ['heron', 'vessel', 'loom', 'seed', 'pendulum', 'crescent', 'bolt', 'hammer', 'chain']
const chart = 'dialog.star-chart[open]'

async function setup(page, width, height, mobile = false) {
  page.setDefaultTimeout(35000)
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile })
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (response.url().startsWith(base.href) && response.status() >= 400) {
      errors.push(response.status() + ' ' + response.url())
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

const aria = (name) => `::-p-aria(${name}[role="button"])`
const saved = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name) ?? 'null'), key)
const stage = (page, id) => page.waitForSelector(`.quest[data-chapter="${id}"] .quest-scroll`, { visible: true })
const readValues = (page) => page.$$eval('[data-control] [data-setting]', (nodes) => nodes.map((el) => Number(el.dataset.setting)))
const mapDialog = 'dialog.expedition-map[open]'

async function capture(page, name) {
  if (!captures) return
  await mkdir(captures, { recursive: true })
  await page.screenshot({ path: path.join(captures, name + '.png') })
}

async function answer(page, option = 0, touch = false) {
  await activate(page, `[data-answer="${option}"]`, touch)
  await page.waitForSelector('.quest-keepsake')
}

async function visit(page, region, selector, touch = false) {
  await activate(page, aria('Mapa'), touch)
  await activate(page, mapDialog + ' ' + aria(region), touch)
  await activate(page, mapDialog + ' ' + selector, touch)
  await page.waitForSelector(mapDialog, { hidden: true })
}

async function openInvestigation(page, name, id, touch = false) {
  await visit(page, name, `[data-field="${id}"]`, touch)
  await page.waitForSelector(`[data-trial="${id}"]`, { visible: true })
}

async function solve(page, id, touch = false) {
  for (let index = 0; index < 3; index++) {
    for (let attempt = 0; attempt < 2 && (await readValues(page))[index] !== trialTargets[id][index]; attempt++) {
      await activate(page, '[data-control="' + index + '"]', touch)
    }
  }
  assert.deepEqual(await readValues(page), trialTargets[id])
  await activate(page, '[data-verify]', touch)
  await page.waitForSelector(`[data-trial="${id}"][data-solved="true"]`, { visible: true })
  await capture(page, 'travessia-' + id)
}

async function notebook(page, tab) {
  await activate(page, aria('Caderneta'))
  const dialog = await page.waitForSelector('dialog.expedition-notebook[open]', { visible: true })
  await activate(page, 'dialog.expedition-notebook ::-p-aria(' + tab + '[role="tab"])')
  return dialog
}

try {
  const page = await browser.newPage()
  await setup(page, 1280, 800)
  await page.goto(base.href, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('canvas', { visible: true, timeout: 65000 })
  await page.waitForFunction(() => !document.querySelector('.scene-loading'), { timeout: 65000 })
  await activate(page, aria('Chegar aos portões'))
  await answer(page)
  await activate(page, aria('Mapa'))
  await activate(page, aria('Relevo 3D'))
  await page.waitForSelector(`${mapDialog} .relief-atlas canvas`, { visible: true })
  await page.waitForFunction(() => document.querySelector('.relief-atlas canvas')?.width > 300)
  await page.select(`${mapDialog} select[aria-label="Região no mapa"]`, 'oasis')
  assert.match(await page.$eval(`${mapDialog} .atlas-log h3`, (heading) => heading.textContent), /Jardins de Mizuki/)
  await page.keyboard.press('Escape')
  await page.waitForSelector(mapDialog, { hidden: true })
  assert.equal(await page.$eval(':focus', (element) => element.textContent), 'Mapa')

  await page.evaluate(() => {
    const context = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl2' && this.closest('.relief-atlas') ? null : context.call(this, type, ...args)
    }
  })
  await activate(page, aria('Mapa'))
  await activate(page, aria('Relevo 3D'))
  await page.waitForSelector(`${mapDialog} .atlas-plan-fallback`, { visible: true })
  assert.equal(await page.$eval(':focus', (element) => element.getAttribute('aria-label')), 'Fechar mapa')
  assert.ok(await page.$('.scene-viewport canvas'))
  await page.keyboard.press('Escape')
  await page.waitForSelector(mapDialog, { hidden: true })
  await activate(page, '.quest-sidepaths-toggle')
  await activate(page, aria('Conversar com Iwao'))
  await activate(page, '[data-topic="vigia"]')
  await activate(page, '[data-dialogue-choice="0"]')
  const firstReply = await page.$eval('.encounter-answered .quest-speech', (el) => el.textContent)
  await activate(page, aria('Encerrar conversa'))
  await activate(page, '[data-next="setsuna"]')
  await stage(page, 'setsuna')
  await answer(page)
  await openInvestigation(page, 'Portões da Última Vigília', 'belfry')
  await activate(page, '[data-verify]')
  assert.match(await page.$eval('.field-feedback', (el) => el.textContent), /0 de 3/)
  // Real first control in the gallery, before solving with keyboard.
  const canvas = await page.waitForSelector('canvas', { visible: true })
  const box = await canvas.boundingBox()
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await page.mouse.click(box.x + box.width * .384, box.y + box.height * .53)
  assert.equal((await readValues(page))[0], 2, 'O clique na lanterna não girou a peça')
  await solve(page, 'belfry')
  await activate(page, aria('Levar a peça'))
  await activate(page, '.quest-sidepaths-toggle')
  await activate(page, '[data-walk="tsumugi"]')
  await page.waitForSelector('.trail-stage', { visible: true })
  await capture(page, 'travessia-trilha')
  await page.keyboard.down('w')
  await page.waitForFunction(() => document.querySelector('#trail-progress')?.value >= 5)
  await page.keyboard.up('w')
  await page.keyboard.down('w')
  await page.waitForSelector(aria('Examinar marco'), { visible: true, timeout: 45000 })
  await page.keyboard.up('w')
  await activate(page, aria('Examinar marco'))
  assert.equal(await page.$eval(':focus', (element) => element.id), 'trail-note-title')
  await page.keyboard.press('Escape')
  await page.waitForSelector('.trail-note', { hidden: true })
  assert.equal(await page.$eval(':focus', (element) => element.textContent), 'Rever marco')
  assert.deepEqual(await saved(page, 'retsu-waymarks-v1'), ['archive'])
  await activate(page, aria('Continuar'))
  await stage(page, 'tsumugi')
  const records = await notebook(page, 'Atos')
  assert.match(await records.evaluate((el) => el.textContent), /A lombada na pedra/)
  await page.keyboard.press('Escape')
  await visit(page, 'Portões da Última Vigília', '[data-meet="iwao"]')
  await activate(page, '.quest-sidepaths-toggle')
  await activate(page, aria('Conversar com Iwao'))
  await activate(page, '[data-topic="vigia"]')
  assert.notEqual(await page.$eval('.encounter-answered .quest-speech', (el) => el.textContent), firstReply)
  await activate(page, aria('Encerrar conversa'))
  console.log('OK · Lanterna em 3D, tentativa parcial, caminhada a pé, marco e resposta de diálogo que muda.')

  await visit(page, 'Arquivo das Vozes', '[data-meet="tsumugi"]')
  await answer(page)
  const seen = new Set(Object.keys((await saved(page, journeySave)).answers))
  while (!seen.has('chosen')) {
    const button = await page.waitForSelector('[data-next]', { visible: true })
    const id = await button.evaluate((el) => el.dataset.next)
    assert.ok(!seen.has(id), 'Repetiu ' + id)
    await activate(page, '[data-next="' + id + '"]')
    await stage(page, id)
    await answer(page)
    seen.add(id)
  }
  await openInvestigation(page, 'Arquivo das Vozes', 'palimpsest')
  await activate(page, aria('Mapa'))
  await page.waitForSelector(mapDialog, { visible: true })
  assert.match(await page.$eval('.atlas-header p', (el) => el.textContent), /Arquivo Inferior/)
  assert.match(await page.$eval('.atlas-log h3', (el) => el.textContent), /Arquivo das Vozes/)
  assert.ok(await page.$('[data-site="archive"] .atlas-objective'))
  assert.match(await page.$eval('[data-field="palimpsest"]', (el) => el.textContent), /Você está aqui/)
  await activate(page, aria('Fechar mapa'))
  await activate(page, '[data-control="0"]')
  assert.deepEqual(await readValues(page), [2, 1, 0], 'O primeiro cilindro deveria arrastar o seguinte')
  await solve(page, 'palimpsest')
  await activate(page, aria('Levar a peça'))
  await openInvestigation(page, 'Jardins de Mizuki', 'cistern')
  await solve(page, 'cistern')
  await activate(page, aria('Levar a peça'))
  assert.deepEqual((await saved(page, trialSave)).solved, ['belfry', 'palimpsest', 'cistern'])
  await activate(page, aria('Mapa'))
  assert.equal(await page.$eval('[data-field="chamber"]', (button) => button.disabled), true)
  assert.ok(await page.$('[data-site="observatory"] .atlas-objective'))
  assert.match(await page.$eval('.atlas-story button', (el) => el.textContent), /Ir ao Observatório/)
  await activate(page, '.atlas-story button')
  await activate(page, aria('Abrir a carta celeste'))
  for (const id of constellations) {
    await activate(page, chart + ' [data-chart-id="' + id + '"]')
    const targets = await page.$$(chart + ' [data-star-index]')
    for (let index = 0; index < targets.length; index++) {
      await activate(page, chart + ' [data-star-index="' + index + '"]')
    }
    await page.waitForSelector(chart + ' .star-discovery', { visible: true })
  }
  await activate(page, chart + ' ' + aria('Revelar o nome'))
  await activate(page, chart + ' ' + aria('Ir à Câmara da Cartógrafa'))
  await page.waitForSelector('[data-trial="chamber"]', { visible: true })
  assert.equal(await page.$('[data-verdict-choice]'), null)
  for (const id of ['belfry', 'palimpsest', 'cistern']) await activate(page, '[data-place-piece="' + id + '"]')
  assert.equal((await saved(page, trialSave)).assembly.length, 3)
  await activate(page, '[data-verdict-choice="share"]')
  await page.waitForSelector('[data-verdict="share"]', { visible: true })
  await capture(page, 'travessia-final-share')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await activate(page, aria('Continuar travessia'))
  await page.waitForSelector('[data-verdict="share"]', { visible: true })
  assert.match(await page.$eval('.field-chamber h2', (el) => el.textContent), /luz além dos portões/)
  await activate(page, aria('Mapa'))
  await page.waitForSelector('[data-site="gate"] .atlas-objective')
  await activate(page, aria('Fechar mapa'))
  await activate(page, aria('Seguir os passos de Lia'))
  for (const scene of ['watch', 'rest', 'map']) {
    await page.waitForSelector('[data-lia-scene="' + scene + '"]', { visible: true })
    await activate(page, '[data-lia-choice="1"]')
    await capture(page, 'travessia-lia-' + scene)
    await activate(page, '[data-lia-advance]')
  }
  await page.waitForSelector('[data-lia-finished="true"]', { visible: true })
  assert.deepEqual((await saved(page, 'retsu-lia-epilogue-v1')).choices, [1, 1, 1])
  await page.reload({ waitUntil: 'domcontentloaded' })
  await activate(page, aria('Continuar travessia'))
  await page.waitForSelector('[data-lia-finished="true"]', { visible: true })
  await activate(page, aria('Voltar à travessia'))
  await stage(page, 'chosen')
  assert.match(await page.$eval('.quest-next-action', (el) => el.textContent), /História concluída/)
  await activate(page, '.quest-sidepaths-toggle')
  await activate(page, aria('Reler o desfecho de Lia'))
  await page.waitForSelector('[data-lia-finished="true"]', { visible: true })
  console.log('OK · Três investigações, nove constelações, câmara final e escolha preservada após recarregar.')

  await activate(page, aria('Voltar à travessia'))
  await activate(page, aria('Mapa'))
  await page.waitForSelector(mapDialog)
  assert.equal(await page.$('.atlas-pin .atlas-objective'), null)
  await activate(page, '.quest-map-sky')
  await page.waitForSelector('.quest-platform')
  await activate(page, aria('Mapa'))
  await activate(page, '[data-site="gate"]')
  await activate(page, '[data-visit-echo="gate"]')
  await activate(page, '[data-echo="gate"]')
  await activate(page, aria('Soltar o pano da alça'))
  await page.waitForSelector('.echo-solution', { visible: true })
  await activate(page, aria('Fechar ecos do juramento'))
  await activate(page, aria('Fechar lugar'))
  await activate(page, '.quest-return')
  await page.waitForSelector('.quest-platform', { visible: true })
  await activate(page, aria('Mapa'))
  await activate(page, '[data-site="gate"]')
  assert.equal(await page.$('[data-visit-echo="gate"]'), null)
  await activate(page, aria('Fechar mapa'))
  console.log('OK · Eco dos Portões recuperado pelo mapa e retorno à plataforma original do Observatório.')

  const guest = await browser.createBrowserContext()
  const mobile = await guest.newPage()
  await setup(mobile, 320, 568, true)
  const sceneDownloads = []
  mobile.on('request', (request) => {
    const route = new URL(request.url()).pathname
    if (/\/models\/|\/SceneStage(?:[-./])/.test(route)) sceneDownloads.push(route)
  })
  const game = await saved(page, journeySave)
  const trials = await saved(page, trialSave)
  await mobile.evaluateOnNewDocument((initial) => {
    if (!localStorage.getItem('retsu-gamebook-v1')) {
      localStorage.setItem('retsu-gamebook-v1', JSON.stringify(initial.game))
      localStorage.setItem('retsu-investigations-v1', JSON.stringify(initial.trials))
      localStorage.setItem('retsu-observatory-v1', JSON.stringify(initial.constellations))
    }
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/.test(type) ? null : original.call(this, type, ...args)
    }
  }, { game, trials: { ...trials, verdict: null, assembly: [], active: 'cistern', solved: ['belfry', 'palimpsest'], values: { ...trials.values, cistern: [0, 1, 0] } }, constellations })
  await mobile.goto(base.href, { waitUntil: 'domcontentloaded' })
  await activate(mobile, aria('Continuar travessia'), true)
  await mobile.waitForSelector('[data-trial="cistern"]', { visible: true })
  assert.equal(await mobile.$('canvas'), null)
  await solve(mobile, 'cistern', true)
  await activate(mobile, aria('Levar a peça'), true)
  await activate(mobile, aria('Entrar na Câmara da Cartógrafa'), true)
  for (const id of ['belfry', 'palimpsest', 'cistern']) await activate(mobile, '[data-place-piece="' + id + '"]', true)
  await activate(mobile, '[data-verdict-choice="archive"]', true)
  await mobile.waitForSelector('[data-verdict="archive"]', { visible: true })
  assert.match(await mobile.$eval('.field-chamber h2', (el) => el.textContent), /margem/)
  assert.ok(await mobile.$eval('.quest-bar', (el) => el.scrollWidth <= el.clientWidth + 1))
  assert.deepEqual(sceneDownloads, [], 'O modo ilustrado não deve baixar a cena 3D ou os modelos')
  await capture(mobile, 'travessia-final-archive-320')
  assert.deepEqual(errors, [])
  console.log('OK · Toque em 320 × 568, terceira investigação e segundo desfecho sem WebGL.')
} finally {
  await browser.close()
}
