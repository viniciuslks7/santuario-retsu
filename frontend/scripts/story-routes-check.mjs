import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'
import { createServer } from 'vite'

const base = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const server = await createServer({
  configFile: false,
  appType: 'custom',
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
})
try {
  const { ENCOUNTERS, ENCOUNTER_IDS } = await server.ssrLoadModule('/src/data/expedition.ts')
  const { canMeet, nextEncounter, discoveryCount, observatoryUnlocked } = await server.ssrLoadModule('/src/store/useExpedition.ts')
  let endings = 0
  function follow(id, answers) {
    assert.ok(canMeet(id, answers), 'Destino bloqueado: ' + id)
    assert.equal(answers[id], undefined, 'Encontro repetido: ' + id)
    assert.equal(observatoryUnlocked(answers), discoveryCount(answers) >= 3)
    for (const choice of ENCOUNTERS[id].choices.keys()) {
      const updated = { ...answers, [id]: choice }
      const next = nextEncounter(id, choice, updated)
      if (id === 'chosen') {
        assert.equal(next, undefined)
        assert.deepEqual(Object.keys(updated).sort(), [...ENCOUNTER_IDS].sort())
        endings++
      } else {
        assert.ok(next, 'Faltou uma indicação depois de ' + id)
        follow(next, updated)
      }
    }
  }
  follow('iwao', {})
  assert.equal(endings, 1024)
  console.log('OK · 1.024 combinações de respostas pela indicação da história chegam aos dez encontros.')
} finally {
  await server.close()
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const errors = []

async function converse(option) {
  const touch = option === 1
  const context = await browser.createBrowserContext()
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(20000)
    page.on('pageerror', (error) => errors.push(error.message))
    await page.setViewport(touch ? { width: 320, height: 568, hasTouch: true, isMobile: true } : { width: 1280, height: 800 })
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
    await page.evaluateOnNewDocument((large) => {
      if (large) localStorage.setItem('retsu-text-v1', 'large')
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.includes('webgl') ? null : original.call(this, type, ...args)
      }
    }, touch)
    async function choose(selector) {
      const link = await page.waitForSelector(selector, { visible: true })
      await link.scrollIntoView()
      if (touch) await link.tap()
      else { await link.focus(); await page.keyboard.press('Enter') }
    }

    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await choose('::-p-aria(Chegar aos portões[role="button"])')
    const visited = new Set()
    let total = 0
    for (let step = 0; step < 10; step++) {
      await choose('[data-answer="' + option + '"]')
      const id = await page.$eval('.quest', (el) => el.dataset.chapter)
      assert.ok(!visited.has(id))
      visited.add(id)
      const controls = await page.$$('.quest-sidepaths-toggle, .quest-next-action button')
      assert.equal(controls.length, 2)
      for (const control of controls) assert.ok(await control.evaluate((el) => {
        const box = el.getBoundingClientRect()
        return box.height >= 44 && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight &&
          el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2))
      }), 'A história e os opcionais precisam estar ao alcance antes de rolar')
      assert.equal(await page.$eval('.quest-sidepaths-toggle', (el) => el.getAttribute('aria-expanded')), 'false')
      await choose('.quest-sidepaths-toggle')
      await choose('.quest-sidepaths button::-p-text(Conversar com)')
      await page.waitForSelector('[data-topic]')
      const topics = await page.$$eval('[data-topic]', (buttons) => buttons.map((el) => el.dataset.topic))
      assert.equal(topics.length, 4)
      for (const topic of topics) {
        await choose('[data-topic="' + topic + '"]')
        await choose('[data-dialogue-choice="' + option + '"]')
        const reply = await page.waitForSelector('.encounter-answered .quest-speech')
        assert.ok((await reply.evaluate((el) => el.textContent.trim())).length > 0)
        await choose('.encounter-topics-back')
        await page.waitForSelector('[data-topic="' + topic + '"] small')
        total++
      }
      await choose('::-p-aria(Encerrar conversa[role="button"])')
      if (step < 9) await choose('[data-next]')
    }
    assert.ok(visited.has('chosen'))
    assert.equal(total, 40)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await choose('::-p-aria(Continuar travessia[role="button"])')
    await choose('::-p-aria(Caderneta[role="button"])')
    for (const id of visited) {
      await choose('[data-notebook-encounter="' + id + '"]')
      assert.equal(await page.$$eval('.notebook-conversations details', (els) => els.length), 4)
    }
    console.log('OK · ' + (touch ? 'Toque a 320 px com texto ampliado' : 'Teclado no desktop') + ': dez encontros, 40 respostas opcionais e caderneta após recarga.')
  } finally {
    await context.close()
  }
}
try {
  await converse(0)
  await converse(1)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
