import * as THREE from 'three'
import { seeded } from '../investigation/roomGeometry'

export function makeWoodgrain() {
  const width = 256, height = 128, bytes = new Uint8Array(width * height * 4)
  const random = seeded(422)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const u = x / width, v = y / height
    const offset = 1.45 * Math.sin(u * 9 + v * 7) + .64 * Math.cos(u * 17 - v * 9)
    const bands = Math.sin(v * 151 + offset) + .41 * Math.sin(v * 303 + 2.3 * offset)
    const knot = Math.exp(-((u - .48) ** 2 * 21 + (v - .443) ** 2 * 350))
    const whorl = Math.cos(91 * Math.hypot((u - .48) * .55, (v - .443) * 1.75))
    const value = 210 + bands * 11 + knot * whorl * 14 + (random() - .5) * 9
    const ix = (y * width + x) * 4
    bytes[ix] = value + 2
    bytes[ix + 1] = value
    bytes[ix + 2] = value - 3
    bytes[ix + 3] = 255
  }
  const grain = new THREE.DataTexture(bytes, width, height)
  grain.generateMipmaps = true
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.minFilter = THREE.LinearMipmapLinearFilter
  grain.magFilter = THREE.LinearFilter
  grain.anisotropy = 4
  grain.needsUpdate = true
  return grain
}
