import assert from 'node:assert/strict'
import { launch, visit, errors, button, tap, checkpoint, pause, drag } from './mobile-walk-fixture.mjs'

// In a single animation tick, render the exact same scene twice. Only the
// culling frustum changes. Both passes use the real camera to rasterize.
function compareViews(turns) {
  const { renderer, scene, camera } = window.walkFrame
  const gl = renderer.getContext()
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
  const pixels = new Uint8Array(w*h*4)
  const control = new Uint8Array(pixels.length)
  const position = camera.quaternion.clone()
  const before = scene.onBeforeRender
  const full = camera.clone()
  full.projectionMatrix.makeScale(.00001,.00001,.00001)
  full.matrixWorldInverse.identity()
  function allVisible(r, s, c, target) {
    full.quaternion.copy(c.quaternion)
    before.call(this, r, s, full, target)
  }
  function sample(target) {
    renderer.render(scene, camera)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,target)
    const { triangles, calls } = renderer.info.render
    return { triangles, calls }
  }

  const samples = []
  try {
    for (const [yaw,pitch] of turns) {
      camera.rotation.set(pitch,-yaw,0,'YXZ')
      scene.onBeforeRender = before
      const clipped = sample(pixels)
      scene.onBeforeRender = allVisible
      const whole = sample(control)
      let different = 0, max = 0
      for (let i=0; i<pixels.length; i++) {
        const d = Math.abs(pixels[i]-control[i])
        if (d) { different++; max = Math.max(max,d) }
      }
      samples.push({ yaw, pitch, w, h, clipped, whole, different, max })
    }
  } finally {
    camera.quaternion.copy(position)
    scene.onBeforeRender = before
    renderer.render(scene, camera)
  }
  return samples
}

const browser = await launch()
try {
  const context = await browser.createBrowserContext()
  const p = await visit(context,true)
  await p.evaluateOnNewDocument(() => {
    // Three's devtools observation event avoids exposing a debug API in the game.
    window.framesDrawn = 0
    window.__THREE_DEVTOOLS__ = new EventTarget()
    window.__THREE_DEVTOOLS__.addEventListener('observe',({ detail: renderer }) => {
      if (!renderer.isWebGLRenderer) return
      const render = renderer.render
      renderer.render = function(scene, camera) {
        const result = render.apply(this,arguments)
        if (camera.isPerspectiveCamera && scene.isScene) {
          window.framesDrawn++
          window.walkFrame = { scene, camera, renderer }
        }
        return result
      }
    })
  })
  const results = []
  for (const [width,height,x,z,yaw,light] of [
    [320,568,0,30,0,'sunset'],
    [390,844,18,20,.79,'day'],
    [740,360,24,-14,.32,'night'],
  ]) {
    await p.setViewport({width,height,isMobile:true,hasTouch:true,deviceScaleFactor:2})
    await p.evaluate((key,pose,time) => {
      localStorage.setItem(key,JSON.stringify(pose))
      localStorage.setItem('retsu-quality-v1','balanced')
      localStorage.setItem('retsu-light-v1',time)
      localStorage.setItem('retsu-motion-v1','play')
      localStorage.setItem('retsu-garden-saucer-v1','water')
    },checkpoint,{ kind:'free', x,z,yaw,pitch:0 },light)
    await p.reload({waitUntil:'domcontentloaded'})
    await p.waitForSelector(button('Retomar caminhada'),{visible:true})
    await p.waitForFunction(() => window.walkFrame)
    await p.evaluate(() => { window.originalRender = window.walkFrame.scene.onBeforeRender })
    await tap(p,button('Retomar caminhada'))
    await p.waitForSelector('.free-walk-pad')
    await p.waitForFunction(() => {
      const f = window.walkFrame
      return f && f.scene.getObjectsByProperty('isGroup',true).some(obj => obj.name.startsWith('Retsu · '))
    })
    await pause(250)
    const shots = await p.evaluate(compareViews,[
      [yaw,0],[yaw+.04,-.18],[yaw+.36,.23],[yaw+1.36,-.63],[yaw+2.75,.48],
      [yaw+3.15,0],[yaw-.44,-.23],[yaw-1.37,.08],[yaw,.01],[yaw,0],
    ])
    console.log(width+' × '+height+' · '+shots.length+' ângulos comparados no canvas')
    assert.equal(shots[0].w,width)
    assert.equal(shots[0].h,height)
    for (const shot of shots) {
      assert.equal(shot.different,0,JSON.stringify(shot))
      assert(shot.clipped.triangles <= shot.whole.triangles)
    }
    results.push(...shots)
    await tap(p,button('Voltar à vista geral'))
    await p.waitForFunction(() => {
      const scene = window.walkFrame.scene
      const ground = scene.children.flatMap(o=>o.getObjectsByProperty('isMesh',true))
        .find(o=>o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 320)
      return scene.onBeforeRender === window.originalRender && ground?.geometry.drawRange.count === Infinity
    })
  }
  // A static reduced-motion view should sleep, wake on a drag and start
  // walking immediately. The timed sample allows for an asynchronous asset.
  await p.setViewport({width:320,height:568,isMobile:true,hasTouch:true})
  await p.evaluate(key => {
    localStorage.setItem(key,JSON.stringify({kind:'free',x:0,z:30,yaw:0,pitch:0}))
    localStorage.setItem('retsu-motion-v1','pause')
  },checkpoint)
  await p.reload({waitUntil:'domcontentloaded'})
  await tap(p,button('Retomar caminhada'))
  await p.waitForFunction(() => window.walkFrame?.scene.getObjectByName('Retsu · iwao') !== undefined)
  await tap(p,button('Ativar som'))
  await pause(1100)
  const idle = await p.evaluate(() => window.framesDrawn)
  await pause(900)
  const extra = await p.evaluate(() => window.framesDrawn) - idle
  assert(extra <= 2,'Quadros extras em repouso: '+extra)
  await tap(p,button('Desativar som'))
  await drag(p,88)
  await p.waitForFunction(() => Math.abs(window.walkFrame.camera.quaternion.y) > .05)
  await tap(p,'.walk-cruise')
  await p.waitForFunction(() => window.walkFrame.camera.position.z < 29)
  await tap(p,'.walk-cruise')
  console.log('Movimento reduzido · '+extra+' quadros extras em 900 ms, giro e passo contínuo retomados.')

  const total = (key,field) => results.reduce((sum,s)=>sum+s[key][field],0)
  assert(total('clipped','triangles') < total('whole','triangles')*.85)
  assert.deepEqual(errors,[])
  console.log(results.length+' vistas sem diferença nos pixels · triângulos',total('whole','triangles'),'→',total('clipped','triangles'))
} finally { await browser.close() }
