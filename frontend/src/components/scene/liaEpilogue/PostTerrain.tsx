import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getGlowTexture } from '../../../lib/particleTextures'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'
import { GeometryAttachment } from '../GeometryAttachment'
import { Masonry } from '../investigation/RoomPrimitives'
import { seeded, type Block } from '../investigation/roomGeometry'
import { postHeight, WATCH_STONES } from './postGeometry'

function grainTexture() {
  const size = 128
  const raster = new Uint8Array(size * size * 4)
  const random = seeded(32401)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const wind = Math.sin(x * Math.PI / 16 + Math.sin(y * .048)) * 9
    const value = 174 + wind + random() * 36
    const offset = (y * size + x) * 4
    raster[offset] = raster[offset + 1] = raster[offset + 2] = value
    raster[offset + 3] = 255
  }
  const texture = new THREE.DataTexture(raster, size, size)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(32, 32)
  texture.needsUpdate = true
  return texture
}

function Basin() {
  const terrain = useMemo(() => {
    const geo = new THREE.PlaneGeometry(149, 149, 90, 90)
    geo.rotateX(-Math.PI / 2)
    const position = geo.attributes.position
    const color = new Float32Array(position.count * 3)
    const sienna = new THREE.Color('#92816b')
    const straw = new THREE.Color('#c6ac83')
    const surface = new THREE.Color()
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i)
      const z = position.getZ(i)
      position.setY(i, postHeight(x, z))
      const shade = .46 + Math.cos(x * .23 + z * .18) * .20 + Math.sin(z * .44 - x * .41) * .075
      surface.lerpColors(sienna, straw, shade)
      surface.toArray(color, i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(color, 3))
    geo.computeVertexNormals()
    return geo
  }, [])
  const grain = useMemo(() => grainTexture(), [])
  useEffect(() => () => terrain.dispose(), [terrain])
  useEffect(() => () => grain.dispose(), [grain])
  return <mesh geometry={terrain} receiveShadow>
    <meshStandardMaterial vertexColors map={grain} bumpMap={grain} bumpScale={.024} roughness={.96} />
  </mesh>
}

function DuneRims() {
  const geometry = useMemo(() => {
    const divisions = 110
    const bands = 7
    const points: number[] = []
    const colors: number[] = []
    const indices: number[] = []
    const near = new THREE.Color('#7c7168')
    const far = new THREE.Color('#b49483')
    const colour = new THREE.Color()
    for (let band = 0; band <= bands; band++) {
      const t = band / bands
      const radius = 25 + t * 91
      const envelope = Math.sin(t * Math.PI) ** 1.35
      for (let i = 0; i <= divisions; i++) {
        const angle = i / divisions * Math.PI * 2
        const x = Math.cos(angle) * radius
        const z = Math.sin(angle) * radius
        const ripple = 3.25 + 3.72 * Math.sin(angle * 5 + t * 3.4) ** 2 + Math.cos(angle * 13 - t * 2) * 1.32
        points.push(x, postHeight(x, z) - .17 + envelope * ripple, z)
        colour.lerpColors(near, far, .23 + t * .42 + Math.sin(angle * 11 + band) * .08)
        colorInto(colour, colors)
        if (band < bands && i < divisions) {
          const start = band * (divisions + 1) + i
          const below = start + divisions + 1
          indices.push(start, below, start + 1, below, below + 1, start + 1)
        }
      }
    }
    const ring = new THREE.BufferGeometry()
    ring.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    ring.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    ring.setIndex(indices)
    ring.computeVertexNormals()
    return ring
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry}><meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} /></mesh>
}

function colorInto(value: THREE.Color, out: number[]) {
  out.push(value.r, value.g, value.b)
}

function EveningSky() {
  return <mesh frustumCulled={false} renderOrder={-100}>
    <sphereGeometry args={[128, 38, 22]} />
    <shaderMaterial side={THREE.BackSide} depthWrite={false} toneMapped={false}
      vertexShader={`
        varying vec3 ray;
        void main() {
          ray = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `}
      fragmentShader={`
        varying vec3 ray;
        float dust(vec2 cell) {
          return fract(sin(dot(cell, vec2(17.343, 52.377))) * 38265.042);
        }
        void main() {
          vec3 rd = normalize(ray);
          float rise = max(0., rd.y);
          vec3 sky = mix(vec3(.58, .39, .265), vec3(.10, .17, .26), smoothstep(.015, .43, rise));
          sky = mix(sky, vec3(.031, .063, .112), smoothstep(.31, .88, rise));
          vec3 sun = normalize(vec3(-.33, .15, -.92));
          float proximity = dot(rd, sun);
          sky += vec3(.53, .31, .14) * pow(max(0., proximity), 20.) * exp(-rise * 2.);
          sky += vec3(.67, .45, .28) * smoothstep(.99962, .99981, proximity);
          float wisps = smoothstep(.56, .83, sin(rd.x * 32. + rd.z * 14.) * .24 + cos(rise * 43. + rd.z * 2.) * .33 + .47);
          sky += vec3(.16, .12, .095) * wisps * exp(-abs(rise - .16) * 7.);
          vec2 uv = vec2(atan(rd.z, rd.x) * 61., rise * 129.);
          float speckle = dust(floor(uv));
          vec2 local = fract(uv) - .5;
          float sparks = step(.984, speckle) * (1. - smoothstep(.035, .13, length(local)));
          sky += vec3(.49, .62, .73) * sparks * smoothstep(.17, .53, rise);
          gl_FragColor = vec4(sky, 1.);
          #include <colorspace_fragment>
        }
      `} />
  </mesh>
}

function TrailPaving() {
  const slabs = useMemo(() => {
    const pieces: Block[] = []
    const random = seeded(4071)
    const colors = ['#998264', '#8b7961', '#b09778', '#9f8c70']
    const route = [...WATCH_STONES, [-12.2, 0, -17.8]] as [number, number, number][]
    for (let segment = 1; segment < route.length; segment++) {
      const [ax, , az] = route[segment - 1]
      const [bx, , bz] = route[segment]
      const distance = Math.hypot(ax - bx, az - bz)
      const angle = Math.atan2(bx - ax, bz - az)
      for (let step = .18; step < distance; step += .56) {
        const t = step / distance
        const x = THREE.MathUtils.lerp(ax, bx, t) + (.41 + random() * .67)
        const z = THREE.MathUtils.lerp(az, bz, t) + (random() - .5) * .31
        pieces.push({ at: [x, postHeight(x, z) + .022, z], size: [.82 + random() * .26, .12, .40 + random() * .16], tint: colors[Math.floor(random() * colors.length)], angle: angle + .19 * random() })
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = -2.9 + i * .60
      const z = 3.91 - i * .405 + Math.sin(i * .5) * .30
      pieces.push({ at: [x, postHeight(x, z) + .018, z], size: [.41, .12, .65], tint: colors[i % 4], angle: -.57 + .18 * Math.sin(i * 2) })
    }
    return pieces
  }, [])
  return <Masonry pieces={slabs} seed={665} />
}

function ScatteredStones() {
  const rocks = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const batch = rocks.current
    if (!batch) return
    const random = seeded(41198)
    const transform = new THREE.Object3D()
    const tint = new THREE.Color()
    const palette = ['#746c63', '#887967', '#a18b75', '#746d62', '#7c7668']
    for (let index = 0; index < batch.count; index++) {
      const a = random() * Math.PI * 2
      const radius = 7.9 + random() * 28
      const x = Math.cos(a) * radius
      const z = Math.sin(a) * radius
      const size = .10 + Math.pow(random(), 2) * .88
      transform.position.set(x, postHeight(x, z) + size * .08, z)
      transform.rotation.set(random(), random() * 7, random())
      transform.scale.set(size * (1.1 + random() * .47), size * .51, size * .76)
      transform.updateMatrix()
      batch.setMatrixAt(index, transform.matrix)
      batch.setColorAt(index, tint.set(palette[index % palette.length]))
    }
    batch.instanceMatrix.needsUpdate = true
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    batch.computeBoundingSphere()
  }, [])
  return <instancedMesh ref={rocks} args={[undefined, undefined, 107]} receiveShadow>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial flatShading roughness={1} />
  </instancedMesh>
}

function DesertPollen({ reducedMotion }: { reducedMotion: boolean }) {
  const grains = useRef<THREE.Points>(null)
  const sprite = useMemo(() => getGlowTexture(), [])
  const points = useMemo(() => {
    const random = seeded(298)
    const positions = new Float32Array(96 * 3)
    for (let index = 0; index < positions.length; index += 3) {
      positions[index] = (random() - .5) * 26
      positions[index + 1] = .2 + random() * 4.4
      positions[index + 2] = (random() - .5) * 24
    }
    return makeBufferGeometry(positions)
  }, [])
  useFrame(({ clock }) => {
    if (!grains.current || reducedMotion) return
    const time = clock.elapsedTime
    grains.current.position.set(Math.sin(time * .17) * .44, Math.cos(time * .29) * .18, Math.sin(time * .12) * .31)
  })
  return <points ref={grains}>
    <GeometryAttachment geometry={points} />
    <pointsMaterial color="#ead4a7" size={.092} opacity={.39} transparent map={sprite} depthWrite={false} blending={THREE.AdditiveBlending} />
  </points>
}

export function PostTerrain({ reducedMotion }: { reducedMotion: boolean }) {
  return <>
    <EveningSky />
    <Basin />
    <DuneRims />
    <TrailPaving />
    <ScatteredStones />
    <DesertPollen reducedMotion={reducedMotion} />
  </>
}
