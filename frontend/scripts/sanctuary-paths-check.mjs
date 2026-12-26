import assert from 'node:assert/strict'
import { launch, visit, errors, button, tap, holdUntil, drag, pause, checkpoint, snapshot } from './mobile-walk-fixture.mjs'

const browser = await launch()
const pin = id => '.atlas-pin[data-site="' + id + '"]'
const stored = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), checkpoint)

async function followCompass(page, site) {
  const selector = '.waypoint-guide[data-waypoint="' + site + '"]'
  await page.waitForSelector(selector, { visible: true })
  for (let i = 0; i < 500; i++) {
    const state = await page.$eval(selector, el => ({
      arrived: el.dataset.arrived === 'true',
      offPath: el.textContent.includes('Volte à trilha'),
      angle: parseFloat(el.querySelector('i').style.transform.replace('rotate(', '')) || 0,
    }))
    if (state.arrived) return
    assert.ok(!state.offPath, 'Sem passagem para ' + site)
    const angle = state.angle > 180 ? state.angle - 360 : state.angle
    const cruising = await page.$eval('.walk-cruise', el => el.ariaPressed === 'true')
    if (Math.abs(angle) > 5) {
      if (cruising) await tap(page, '.walk-cruise')
      await drag(page, angle * Math.PI / 180 / .0049)
    } else if (!cruising) await tap(page, '.walk-cruise')
    assert.doesNotMatch(await page.$eval('.free-walk-dock', el => el.innerText), /Contorne o obstáculo/, site)
    await pause(140)
  }
  assert.fail('A bússola não chegou a ' + site + ': ' + JSON.stringify(await stored(page)))
}

async function storyPaths() {
  const ctx = await browser.createBrowserContext()
  let page = await visit(ctx, true)
  await page.evaluate(() => {
    const key = 'retsu-gamebook-v1'
    const save = JSON.parse(localStorage.getItem(key))
    save.active = 'iwao'
    save.answers.chosen = 0
    localStorage.setItem(key, JSON.stringify(save))
  })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await tap(page, button('Continuar travessia'))
  // A circuit visiting every undirected story route once, via the player's map.
  const circuit = [
    ['archive','tsumugi','letter'], ['oasis','mizuki','herbarium'], ['dune','chosen','wind'],
    ['observatory',null,'nightlamp'], ['oasis','mizuki','reflection'], ['gate','iwao','saucer'],
    ['dune','chosen','pennant'], ['archive','tsumugi','rubbing'], ['observatory',null,'correction'],
    ['gate','iwao','watchbell'], ['archive','tsumugi','letter'], ['gate','iwao','letter'],
  ]
  const routes = process.env.RETSU_PATH_SMOKE ? circuit.slice(0, 4) : circuit
  for (const [index, [site, meet, path]] of routes.entries()) {
    await tap(page, button('Mapa'))
    await tap(page, '.atlas-walk-mode input')
    await tap(page, pin(site))
    if (meet) await tap(page, '[data-meet="' + meet + '"]')
    await page.waitForSelector('.trail-banner .waypoint-guide[data-waypoint="' + site + '"]')
    if (index === 3 || index === 8) {
      await holdUntil(page, '.trail-forward', () => document.querySelector('#trail-progress').value >= 28)
      const progress = await page.$eval('#trail-progress', el => el.value)
      await page.close()
      page = await visit(ctx)
      await tap(page, button('Retomar caminhada'))
      await page.waitForFunction(p => Math.abs(document.querySelector('#trail-progress')?.value - p) <= 1, {}, progress)
      await page.waitForSelector('.waypoint-guide[data-waypoint="' + site + '"]')
    }
    await holdUntil(page, '.trail-forward', () => document.querySelector('#trail-progress').value >= 94)
    await tap(page, '.trail-next [aria-expanded]')
    const choice = '.trail-note [data-path="' + path + '"]'
    await page.waitForSelector(choice)
    if (index === 1) {
      await page.close()
      page = await visit(ctx)
      await tap(page, button('Retomar caminhada'))
      await page.waitForSelector(choice + '[data-choice="open"]')
    }
    if (index < 10) {
      await page.waitForSelector(choice + '[data-choice="open"]')
      const actions = await page.$$(choice + ' button')
      const box = await actions[index % 2].boundingBox()
      assert.ok(box.height >= 44 && box.x >= 0 && box.x + box.width <= 321)
      await actions[index % 2].tap()
    }
    await page.waitForSelector(choice + ' [role="status"]')
    if (index >= 10) assert.match(await page.$eval(choice, el => el.textContent), /muralha, com uma janela acesa/)
    if (index === 0) await snapshot(page, 'trilha-carta')
    await tap(page, button('Continuar'))
    await page.waitForSelector('.trail-stage', { hidden: true })
    assert.equal(await stored(page), null)
    console.log('Trilha · ' + path + ' → ' + site)
  }
  await tap(page, button('Caderneta'))
  await tap(page, 'dialog.expedition-notebook ::-p-aria(Atos[role="tab"])')
  const record = '[data-notebook-path="letter"]'
  await tap(page, record + ' summary')
  assert.match(await page.$eval(record, el => el.innerText), /Abrir na guarita/)
  await tap(page, record + ' .notebook-return')
  await page.waitForSelector('[data-memory="letter"][open] p', { visible: true })
  assert.match(await page.$eval('[data-memory="letter"]', el => el.innerText), /rachadura no vidro/)
  assert.equal(!!await page.$('[data-secret="iwao"]'), routes.length === circuit.length)
  await snapshot(page,'trilha-lembranca-iwao')
  await tap(page, button('Encerrar conversa'))
  console.log('Caderneta · carta, memória e condição da cena de Iwao')
  await ctx.close()
}

async function freePaths() {
  const ctx = await browser.createBrowserContext()
  let page = await visit(ctx, true)
  await page.evaluate(() => localStorage.setItem('retsu-fortress-v1', JSON.stringify({discovered:true, opened:0})))
  await page.reload({ waitUntil:'domcontentloaded' })
  await tap(page, button('Continuar travessia'))
  await tap(page, button('Mapa'))
  await tap(page, '.atlas-pin-mode')
  await tap(page, pin('archive'))
  await tap(page, button('Caminhar até a marca'))
  const circuit = [
    ['archive','letter'], ['fortress','bookmark'], ['dune','receipt'], ['observatory','nightlamp'],
    ['fortress','prism'], ['oasis','wick'], ['gate','saucer'], ['fortress','doorbell'],
  ]
  const routes = process.env.RETSU_PATH_SMOKE ? circuit.slice(0, 2) : circuit
  for (const [index, [site, path]] of routes.entries()) {
    if (index) {
      await tap(page, '.free-walk-heading ' + button('Mapa'))
      await tap(page, '.walk-chart ' + pin(site))
    }
    await followCompass(page, site)
    await tap(page, '.walk-examine')
    const choice = '.walk-discovery [data-path="' + path + '"]'
    await page.waitForSelector(choice)
    await tap(page, choice + ' button:nth-child(2)')
    await page.waitForSelector(choice + ' [role="status"]')
    if (index === 1) await snapshot(page,'biblioteca-marco')
    if (index === 1) {
      await page.close()
      page = await visit(ctx)
      await tap(page, button('Retomar caminhada'))
      await page.waitForSelector(choice + ' [role="status"]')
      assert.match(await page.$eval(choice, el => el.textContent), /laço no puxador/)
    }
    await tap(page, button('Voltar à caminhada'))
    await page.waitForSelector('.waypoint-guide[data-arrived="true"]')
    console.log('Caminhada livre · ' + path + ' → ' + site)
  }
  await ctx.close()
}
try {
  if (process.env.RETSU_PATH_MODE !== 'free') await storyPaths()
  if (process.env.RETSU_PATH_MODE !== 'story') await freePaths()
  assert.deepEqual(errors, [])
} finally { await browser.close() }
