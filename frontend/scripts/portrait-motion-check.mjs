import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const base = process.env.RETSU_URL ?? 'http://127.0.0.1:5173/'
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
})
const cast = ['iwao', 'setsuna', 'tsumugi', 'haruki', 'ranmaru', 'raizo', 'mizuki', 'kyoya', 'lara', 'chosen']
const stars = ['heron', 'vessel', 'loom', 'seed', 'pendulum', 'crescent', 'bolt', 'hammer', 'chain']
const values = { belfry: [2, 0, 1], palimpsest: [0, 2, 1], cistern: [1, 0, 2] }
const mobile = { width: 360, height: 740, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }
const desktop = { width: 1280, height: 800, deviceScaleFactor: 1 }
const errors = []

async function encounter(id, viewport, preference = 'no-preference', blockVideo = false) {
  const page = await browser.newPage()
  page.setDefaultTimeout(18000)
  const requests = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('.mp4')) requests.push(request.url())
  })
  if (blockVideo) {
    await page.setRequestInterception(true)
    page.on('request', (request) => new URL(request.url()).pathname.endsWith('.mp4') ? request.abort() : request.continue())
  }
  await page.setViewport(viewport)
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: preference }])
  const history = {
    'retsu-gamebook-v1': { active: cast.includes(id) ? id : 'chosen', answers: Object.fromEntries(cast.map((n) => [n, 0])) },
    'retsu-lia-epilogue-v1': { active: id === 'lia', choices: [], stageIndex: 0 },
    'retsu-observatory-v1': stars,
    'retsu-investigations-v1': { active: id === 'lyana' ? 'chamber' : null, values, solved: Object.keys(values),
      assembly: Object.keys(values), verdict: id === 'lia' ? 'share' : null },
  }
  await page.evaluateOnNewDocument((saved) => {
    localStorage.clear()
    for (const [key, value] of Object.entries(saved)) localStorage.setItem(key, JSON.stringify(value))
    // These dialogues must also work on the illustrated path when no GPU is available.
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.includes('webgl') ? null : getContext.call(this, kind, ...args)
    }
  }, history)
  await page.goto(base, { waitUntil: 'domcontentloaded' })
  await (await page.waitForSelector('::-p-aria(Continuar travessia[role="button"])')).click()
  if (id === 'lyana') {
    const letter = await page.waitForSelector('.field-chamber details summary')
    assert.deepEqual(requests, [], 'O bilhete fechado baixou mídia')
    await letter.click()
  }
  await page.waitForFunction((target) => Array.from(document.querySelectorAll('.animated-portrait img')).some((img) =>
    new URL(img.currentSrc || location.href).pathname.endsWith('/' + target + '.webp') && img.naturalWidth === 648), {}, id)
  return { page, requests }
}

async function playing(page, id) {
  await page.waitForFunction((name) => {
    const video = document.querySelector('.animated-portrait video')
    return video?.dataset.playing === 'true' && !video.paused && video.currentTime > 0.03 &&
      new URL(video.currentSrc).pathname.endsWith('/' + name + '.mp4') && getComputedStyle(video).opacity === '1'
  }, {}, id)
}

try {
  for (const [index, id] of [...cast, 'lia', 'lyana'].entries()) {
    const { page, requests } = await encounter(id, index % 2 ? desktop : mobile)
    await playing(page, id)
    const frames = await page.$eval('.animated-portrait video', async (video, character) => {
      video.pause()
      const canvas = document.createElement('canvas')
      canvas.width = 216
      canvas.height = 288
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const pixels = async (time) => {
        await new Promise((resolve) => {
          video.addEventListener('seeked', resolve, { once: true })
          video.currentTime = time
        })
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        return ctx.getImageData(0, 0, canvas.width, canvas.height).data
      }
      const rest = await pixels(0)
      let changed = 0
      let eyeDifference = 0
      let hairDifference = 0
      for (const time of [.65, 1.2, 1.85, 2.4, 3.8]) {
        const pose = await pixels(time)
        if (character === 'chosen') {
          const meanDifference = (x, y, width, height) => {
            let total = 0
            for (let row = y; row < y + height; row++) {
              for (let col = x; col < x + width; col++) {
                const at = (row * canvas.width + col) * 4
                for (let c = 0; c < 3; c++) total += Math.abs(rest[at + c] - pose[at + c])
              }
            }
            return total / (3 * width * height)
          }
          eyeDifference = Math.max(eyeDifference, meanDifference(70, 49, 20, 15), meanDifference(99, 44, 22, 15))
          hairDifference = Math.max(hairDifference, meanDifference(14, 23, 36, 40))
        }
        let count = 0
        for (let at = 0; at < pose.length; at += 4) {
          if (Math.abs(rest[at] - pose[at]) + Math.abs(rest[at + 1] - pose[at + 1]) + Math.abs(rest[at + 2] - pose[at + 2]) > 65) count++
        }
        changed = Math.max(changed, count)
      }
      await video.play()
      return { changed, eyeDifference, hairDifference, width: video.videoWidth, height: video.videoHeight, muted: video.muted, loop: video.loop }
    }, id)
    assert.deepEqual([frames.width, frames.height, frames.muted, frames.loop], [648, 864, true, true])
    assert.ok(frames.changed > 65, id + ' não moveu o desenho em tamanho de diálogo')
    assert.ok(requests.length && requests.every((url) => new URL(url).pathname.endsWith('/' + id + '.mp4')))
    if (id === 'chosen') {
      assert.ok(frames.eyeDifference < 2, 'O vento deslocou o olhar da Chosen')
      assert.ok(frames.hairDifference > 8, 'As mechas da Chosen ficaram imóveis')
    }
    if (id === 'iwao') {
      await page.click('::-p-aria(Mapa[role="button"])')
      await page.waitForSelector('dialog.expedition-map[open]', { visible: true })
      await page.waitForFunction(() => !document.querySelector('.animated-portrait video'))
      await page.click('::-p-aria(Fechar mapa[role="button"])')
      await playing(page, id)
      await page.click('.quest-sidepaths-toggle')
      await page.click('::-p-aria(Conversar com Iwao[role="button"])')
      await page.locator('[data-topic]').click()
      await page.locator('[data-dialogue-choice]').click()
      await playing(page, id)
    }
    console.log('OK · ' + id + ' (' + frames.changed + ' pixels de gesto em 216 × 288)')
    await page.close()
  }
  const reduced = await encounter('chosen', mobile, 'reduce')
  assert.equal(await reduced.page.$('.animated-portrait video'), null)
  assert.deepEqual(reduced.requests, [])
  await reduced.page.close()
  const failed = await encounter('lia', mobile, 'no-preference', true)
  await failed.page.waitForFunction(() => document.querySelector('.animated-portrait video')?.error)
  assert.equal(await failed.page.$eval('.animated-portrait video', (el) => getComputedStyle(el).opacity), '0')
  await failed.page.click('[data-lia-choice="0"]')
  await failed.page.waitForSelector('[data-lia-advance]')
  await failed.page.close()
  assert.deepEqual(errors, [])
  console.log('OK · pausa no mapa, conversas, movimento reduzido e diálogo com falha de vídeo.')
} finally {
  await browser.close()
}
