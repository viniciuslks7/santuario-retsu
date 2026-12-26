import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { createServer } from 'vite'

const vite = await createServer({
  configFile: false, appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, watch: null },
})

function checkMesh(name, geo) {
  const count = geo.attributes.position.count
  assert(count > 0, name)
  for (const attribute of ['position','normal','color']) {
    const a = geo.attributes[attribute]
    assert(a.count === count && a.array.every(Number.isFinite), name+' · '+attribute)
  }
  assert(geo.index?.array.every(i => i < count) && geo.index.count % 3 === 0, name+' · índice')
}

try {
  const load = file => vite.ssrLoadModule('/src/components/scene/residents/'+file+'.ts')
  const { ENCOUNTER_IDS } = await vite.ssrLoadModule('/src/data/expedition.ts')
  const { pathIds } = await vite.ssrLoadModule('/src/data/pathStories.ts')
  const { outfit, sleeve } = await load('costume')
  const { carryWeapon } = await load('mesh')
  const { rigSleeve } = await load('arm')
  const { keepsake } = await load('keepsake')
  const { gardenJug } = await load('handwork')
  const loader = new GLTFLoader()
  let variants = 0, arms = 0

  for (const id of ENCOUNTER_IDS) {
    const file = await readFile(new URL('../public/models/'+id+'.glb',import.meta.url))
    const { scene } = await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
    const suit = outfit(id)
    const torsoCount = suit.body.attributes.position.count
    suit.body = carryWeapon(id,scene,suit.body)
    const vertices = suit.body.attributes.position
    assert(vertices.count > torsoCount, id+' · arma ausente')
    // The mount, weapon and jacket share one mesh. Test every appended vertex
    // in the coordinate system of the head, including the guard and hilt.
    for (let i=torsoCount; i<vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i)-.801, z = vertices.getZ(i)-.015
      assert(Math.hypot(x,y,z) > .202, id+' · arma dentro da cabeça')
      if (y > -.23) assert(z < 0, id+' · arma à frente do rosto')
    }
    for (const [name,part] of Object.entries(suit)) {
      if (!part) continue
      checkMesh(id+' · '+name, part)
      part.dispose()
    }
    for (const [side,holding] of [[1,false],[-1,false],[-1,true]]) {
      const geo = rigSleeve(sleeve(id,side,holding))
      checkMesh(id+' · manga',geo)
      for (const channel of ['position','normal']) {
        const targets = geo.morphAttributes[channel]
        assert.equal(targets.length,2)
        assert(targets.every(a=>a.count === geo.attributes.position.count && a.array.every(Number.isFinite)))
      }
      geo.dispose()
      arms++
    }
    const tokens = [0,1].map(choice=>{
      const options = Object.fromEntries(pathIds.map(k => [k,choice]))
      const prop = id === 'mizuki' ? gardenJug(options) : keepsake(id,options)
      assert(prop, id+' · lembrança ausente')
      checkMesh(id+' · lembrança '+choice,prop)
      variants++
      return prop
    })
    // A different choice must leave a visible difference in form or pigment.
    const identical = ['position','color'].every(key=>{
      const [a,b] = tokens.map(g=>g.attributes[key].array)
      return a.length===b.length && a.every((v,i)=>v===b[i])
    })
    assert(!identical,id+' · lembranças idênticas')
    for (const prop of tokens) prop.dispose()
    scene.traverse(node=>{
      if (node.isMesh) {
        node.geometry.dispose()
        node.material.dispose()
      }
    })
  }
  console.log('OK · '+ENCOUNTER_IDS.length+' trajes e armas, '+arms+' braços e '+variants+' lembranças.')
} finally {
  await vite.close()
}
