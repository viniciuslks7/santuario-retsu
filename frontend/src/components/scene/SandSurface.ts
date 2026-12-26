import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { DUNE_EXTENT } from '../../lib/dunes'

// Height and albedo use the same tile. All waves have integer periods across
// the boundary, so the footprint of a ripple does not jump at the tile seam.
export function makeSandSurface() {
  const size = 320
  const data = new Uint8ClampedArray(size * size * 4)
  const step = Math.PI * 2 / size
  let seed = 6731
  for (let y = 0; y < size; y++) {
    const v = y * step
    for (let x = 0; x < size; x++) {
      const u = x * step
      const bank = Math.sin(2*v + u) + .47*Math.cos(3*u - v)
      const wash = Math.sin(v + .95*Math.sin(2*u))
      const phase = 4*u + 14*v + .97*Math.cos(3*u + v) + .69*Math.sin(6*u - 2*v) + bank
      const wave = .75*Math.sin(phase) + .25*Math.sin(phase*2 - .67)
      const ribs = (.79 + .19*bank)*wave
      const filament = Math.sin(23*v + 5*u - 1.7*bank)
      seed = (1664525 * seed + 1013904223) >>> 0
      const random = seed / 4294967296
      const grains = (random - .5)*.105 + (random < .019 ? -.17 : random > .982 ? .15 : 0)
      const shade = .77 + ribs*.076 + wash*.024 + bank*.029 + filament*.012 + grains
      const i = (y*size + x)*4
      data[i] = 255*shade
      data[i+1] = 255*(shade + .019*ribs)
      data[i+2] = 255*(shade - .027*bank)
      data[i+3] = 255
    }
  }
  const texture = new DataTexture(new Uint8Array(data.buffer), size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(DUNE_EXTENT/10, DUNE_EXTENT/10)
  texture.anisotropy = 4
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
