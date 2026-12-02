import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ConstellationId } from '../../store/useObservatory'

let skyPlate: HTMLCanvasElement | undefined

// Bake the vellum-like filaments once. The telescope then spends one textured
// draw per frame for the nebula and the entire background star field.
function celestialPlate() {
  if (skyPlate) return skyPlate
  let seed = 73849959
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const lattice = Float32Array.from({ length: 128 * 128 }, random)
  function noise(x: number, y: number) {
    const ix = Math.floor(x), iy = Math.floor(y)
    let u = x - ix, v = y - iy
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    const a = (iy & 127) * 128, b = ((iy + 1) & 127) * 128
    const left = ix & 127, right = (ix + 1) & 127
    const top = lattice[a + left] * (1 - u) + lattice[a + right] * u
    const bottom = lattice[b + left] * (1 - u) + lattice[b + right] * u
    return top * (1 - v) + bottom * v
  }
  const mist = document.createElement('canvas')
  mist.width = mist.height = 384
  const ink = mist.getContext('2d')!
  const raster = ink.createImageData(mist.width, mist.height)
  for (let row = 0; row < mist.height; row++) for (let col = 0; col < mist.width; col++) {
    const x = col / mist.width, y = row / mist.height
    const broad = noise(7 * x, 7 * y)
    const dust = .48 * broad + .31 * noise(17 * x + 4 * broad, 17 * y) +
      .15 * noise(41 * x, 41 * y) + .06 * noise(99 * x, 99 * y)
    const latitude = y - .84 + .63 * x + (broad - .5) * .16
    const ribbon = Math.exp(-latitude * latitude * 34)
    const seam = Math.exp(-((latitude + .025) ** 2) * 1450)
    const cloud = ribbon * Math.max(0, dust - .17) * (1 - .79 * seam)
    const rose = noise(4 * x + 42, 4 * y) * ribbon
    const i = 4 * (row * mist.width + col)
    raster.data[i] = 8 + broad * 4 + cloud * (41 + rose * 29)
    raster.data[i + 1] = 15 + broad * 5 + cloud * (60 - rose * 21)
    raster.data[i + 2] = 31 + broad * 8 + cloud * 84
    raster.data[i + 3] = 255
  }
  ink.putImageData(raster, 0, 0)

  const plate = document.createElement('canvas')
  plate.width = plate.height = 1024
  const ctx = plate.getContext('2d')!
  ctx.drawImage(mist, 0, 0, plate.width, plate.height)
  const palette = ['174,199,234', '231,211,168', '213,225,233']
  for (let i = 0; i < 2000; i++) {
    const x = random() * plate.width, y = random() * plate.height
    const brightness = random() ** 3
    const size = .28 + brightness * .78
    const rgb = palette[i % palette.length]
    ctx.fillStyle = 'rgba(' + rgb + ',' + (.14 + brightness * .65) + ')'
    ctx.beginPath()
    ctx.arc(x, y, size, 0, Math.PI * 2)
    ctx.fill()
    if (brightness > .98) {
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 5)
      halo.addColorStop(0, 'rgba(' + rgb + ',.37)')
      halo.addColorStop(1, 'rgba(' + rgb + ',0)')
      ctx.fillStyle = halo
      ctx.fillRect(x - 5, y - 5, 10, 10)
    }
  }
  skyPlate = plate
  return plate
}

export function LensSky({ chapter }: { chapter: ConstellationId }) {
  const size = useThree((state) => state.size)
  const aspect = size.width / Math.max(1, size.height)
  const plate = useMemo(() => {
    const texture = new THREE.CanvasTexture(celestialPlate())
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => plate.dispose(), [plate])
  return <mesh name="Céu da lente" frustumCulled={false} renderOrder={-100}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial depthTest={false} depthWrite={false} toneMapped={false}
      uniforms={{
        framing: { value: new THREE.Vector2(Math.min(1, aspect), Math.min(1, 1 / aspect)) },
        flip: { value: new THREE.Vector2(chapter === 'vessel' ? -1 : 1, chapter === 'loom' ? -1 : 1) },
        plate: { value: plate },
      }}
      vertexShader={`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`}
      fragmentShader={`uniform vec2 framing; uniform vec2 flip; uniform sampler2D plate; varying vec2 vUv;
        void main() {
          vec2 p = (vUv - .5) * framing * flip + .5;
          gl_FragColor = texture2D(plate, p);
          #include <colorspace_fragment>
        }`} />
  </mesh>
}
