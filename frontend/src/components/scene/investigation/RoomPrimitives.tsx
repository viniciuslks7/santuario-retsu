import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCursor } from '@react-three/drei'
import * as THREE from 'three'
import { getGlowTexture } from '../../../lib/particleTextures'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'
import { GeometryAttachment } from '../GeometryAttachment'
import { assembleParts, buildArch, makeGrain, seeded, type Block, type ControlIndex, type Point } from './roomGeometry'

export function Masonry({ pieces, seed = 4 }: { pieces: readonly Block[]; seed?: number }) {
  const batch = useRef<THREE.InstancedMesh>(null)
  const texture = useMemo(() => makeGrain(seed), [seed])
  useEffect(() => () => texture.dispose(), [texture])
  useLayoutEffect(() => {
    const mesh = batch.current
    if (!mesh) return
    const transform = new THREE.Object3D()
    const color = new THREE.Color()
    for (const [index, piece] of pieces.entries()) {
      transform.position.set(...piece.at)
      transform.scale.set(...piece.size)
      transform.rotation.y = piece.angle ?? 0
      transform.updateMatrix()
      mesh.setMatrixAt(index, transform.matrix)
      mesh.setColorAt(index, color.set(piece.tint ?? '#99907b'))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [pieces])
  return <instancedMesh ref={batch} args={[undefined, undefined, pieces.length]} receiveShadow>
    <boxGeometry />
    <meshStandardMaterial map={texture} bumpMap={texture} bumpScale={.085} roughness={.92} />
  </instancedMesh>
}

export function StoneArch({ positions, radius, width, depth, color }: {
  positions: readonly Point[]
  radius: number
  width: number
  depth: number
  color: string
}) {
  const arches = useRef<THREE.InstancedMesh>(null)
  const arch = useMemo(() => buildArch(radius, width, depth), [radius, width, depth])
  const texture = useMemo(() => makeGrain(43), [])
  useEffect(() => () => arch.dispose(), [arch])
  useEffect(() => () => texture.dispose(), [texture])
  useLayoutEffect(() => {
    const batch = arches.current
    if (!batch) return
    const transform = new THREE.Matrix4()
    positions.forEach(([x, y, z], i) => batch.setMatrixAt(i, transform.makeTranslation(x, y, z)))
    batch.instanceMatrix.needsUpdate = true
    batch.computeBoundingSphere()
  }, [positions])
  return <instancedMesh ref={arches} args={[arch, undefined, positions.length]} receiveShadow>
    <meshStandardMaterial color={color} vertexColors map={texture} bumpMap={texture} bumpScale={.055} roughness={.84} />
  </instancedMesh>
}

export function Mark({ label, at, size = .37, glow = '#e5bd82' }: {
  label: string; at: Point; size?: number; glow?: string
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 128, 128)
    const gradient = ctx.createRadialGradient(45, 42, 0, 67, 60, 76)
    gradient.addColorStop(0, '#3a382f')
    gradient.addColorStop(1, '#111f22')
    ctx.beginPath()
    ctx.arc(64, 64, 55, 0, Math.PI * 2)
    ctx.fillStyle = gradient
    ctx.fill()
    ctx.strokeStyle = glow
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.globalAlpha = .56
    ctx.beginPath()
    ctx.arc(64, 64, 45, 0, Math.PI * 2)
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.globalAlpha = 1
    ctx.fillStyle = '#fff3d9'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 62px Georgia, serif'
    ctx.fillText(label, 64, 68)
    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    return map
  }, [glow, label])
  useEffect(() => () => texture.dispose(), [texture])
  return <mesh position={at}>
    <planeGeometry args={[size, size]} />
    <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  </mesh>
}

/** The larger invisible pick volume keeps the whole object usable on narrow screens. */
export function Station({ at, index, accent, solved, tagOffset, hitSize = [1.32, 1.55, 1.12], onControl, children }: {
  at: Point
  index: ControlIndex
  accent: string
  solved: boolean
  tagOffset: Point
  hitSize?: Point
  onControl: (index: ControlIndex) => void
  children: ReactNode
}) {
  const [hovered, setHovered] = useState(false)
  useCursor(hovered && !solved)
  return (
    <group position={at} name={'investigation-control-' + index} onClick={(event) => {
      event.stopPropagation()
      if (!solved && event.delta < 8) onControl(index)
    }} onPointerOver={(event) => { event.stopPropagation(); setHovered(true) }}
      onPointerOut={() => setHovered(false)}>
      {children}
      <mesh position-z={.34} visible={false}>
        <boxGeometry args={hitSize} />
      </mesh>
      <Mark label={String(index + 1)} at={tagOffset} glow={hovered || solved ? '#ffdc98' : accent} />
    </group>
  )
}

export function Glow({ color, at, scale, intensity = .36 }: {
  color: string
  at: Point
  scale: number
  intensity?: number
}) {
  const sprite = useMemo(() => getGlowTexture(), [])
  return <sprite position={at} scale={[scale, scale, 1]}>
    <spriteMaterial map={sprite} color={color} transparent opacity={intensity} depthWrite={false}
      toneMapped={false} blending={THREE.AdditiveBlending} />
  </sprite>
}

export function FloorShade({ at, extent, opacity = .37 }: { at: Point; extent: [number, number]; opacity?: number }) {
  const map = useMemo(() => getGlowTexture(), [])
  return <mesh position={at} rotation-x={-Math.PI / 2}>
    <planeGeometry args={extent} />
    <meshBasicMaterial map={map} color="#1e1a19" transparent opacity={opacity} depthWrite={false} />
  </mesh>
}

/** Revealed relics rise onto the same sightline as the mechanism. */
export function FoundObject({ at, reducedMotion, children }: { at: Point; reducedMotion: boolean; children: ReactNode }) {
  const relic = useRef<THREE.Group>(null)
  const [startY] = useState(at[1] - (reducedMotion ? 0 : .58))
  useFrame(({ clock }, delta) => {
    if (!relic.current) return
    if (reducedMotion) {
      relic.current.position.y = at[1]
      relic.current.rotation.y = 0
      return
    }
    relic.current.position.y = THREE.MathUtils.damp(relic.current.position.y, at[1] + Math.sin(clock.elapsedTime * 1.72) * .058, 2.8, delta)
    relic.current.rotation.y = Math.sin(clock.elapsedTime * .77) * .10
  })
  return <group ref={relic} position={[at[0], startY, at[2]]}>{children}</group>
}

export interface SconceFixture {
  at: Point
  color: string
  phase: number
}

export function Sconces({ fixtures, reducedMotion }: { fixtures: readonly SconceFixture[]; reducedMotion: boolean }) {
  const bodies = useRef<THREE.InstancedMesh>(null)
  const flames = useRef<THREE.InstancedMesh>(null)
  const transform = useMemo(() => new THREE.Object3D(), [])
  const body = useMemo(() => assembleParts([
    { geometry: new THREE.BoxGeometry(.33, .76, .13), at: [0, .12, -.24], color: '#443328' },
    { geometry: new THREE.CylinderGeometry(.31, .12, .22, 10), color: '#b69558' },
    { geometry: new THREE.TorusGeometry(.278, .031, 5, 18), at: [0, .125, 0], color: '#d1ae6e' },
  ]), [])
  useEffect(() => () => body.dispose(), [body])
  useLayoutEffect(() => {
    const stands = bodies.current
    const fire = flames.current
    if (!stands || !fire) return
    const matrix = new THREE.Matrix4()
    const color = new THREE.Color()
    const scale = new THREE.Matrix4().makeScale(.94, 1, 1)
    fixtures.forEach(({ at: [x, y, z], color: tint }, index) => {
      stands.setMatrixAt(index, matrix.makeTranslation(x, y, z))
      fire.setMatrixAt(index, matrix.makeTranslation(x, y + .34, z).multiply(scale))
      fire.setColorAt(index, color.set(tint))
    })
    stands.instanceMatrix.needsUpdate = true
    fire.instanceMatrix.needsUpdate = true
    if (fire.instanceColor) fire.instanceColor.needsUpdate = true
    stands.computeBoundingSphere()
    fire.computeBoundingSphere()
  }, [fixtures, reducedMotion])
  useFrame(({ clock }) => {
    const fire = flames.current
    if (!fire || reducedMotion) return
    const time = clock.elapsedTime
    fixtures.forEach(({ at: [x, y, z], phase }, index) => {
      transform.position.set(x, y + .34, z)
      transform.scale.set(1 + Math.sin(time * 8 + phase) * .06, 1 + Math.sin(time * 6 + phase) * .15, 1)
      transform.rotation.z = Math.sin(time * 4 + phase) * .10
      transform.updateMatrix()
      fire.setMatrixAt(index, transform.matrix)
    })
    fire.instanceMatrix.needsUpdate = true
  })
  return <>
    <instancedMesh ref={bodies} args={[body, undefined, fixtures.length]}>
      <meshStandardMaterial vertexColors metalness={.66} roughness={.40} />
    </instancedMesh>
    <instancedMesh ref={flames} args={[undefined, undefined, fixtures.length]}>
      <octahedronGeometry args={[.19, 0]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
    {fixtures.map(({ at: [x, y, z], color }, index) => <Glow key={index} at={[x, y + .34, z + .1]} color={color} scale={1.55} intensity={.6} />)}
  </>
}

/** A soft beam with analytic falloff and crossed faces. No volumetric render pass. */
export function Shaft({ source, end, width, color, opacity }: {
  source: Point; end: Point; width: number; color: string; opacity: number
}) {
  const { rotation, length } = useMemo(() => {
    const displacement = new THREE.Vector3(...end).sub(new THREE.Vector3(...source))
    return {
      length: displacement.length(),
      rotation: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), displacement.normalize()),
    }
  }, [source, end])
  const uniforms = useMemo(() => ({
    tint: { value: new THREE.Color(color) },
    strength: { value: opacity },
  }), [color, opacity])
  return <group position={source} quaternion={rotation}>
    {[0, Math.PI / 2].map((angle) => <mesh key={angle} rotation-y={angle} position-y={length / 2} renderOrder={2}>
      <planeGeometry args={[width * 2, length]} />
      <shaderMaterial uniforms={uniforms} transparent depthWrite={false} side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        vertexShader={`
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            p.x *= .25 + uv.y * .75;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
          }
        `}
        fragmentShader={`
          varying vec2 vUv;
          uniform vec3 tint;
          uniform float strength;
          void main() {
            float edge = 1. - smoothstep(.04, .48, abs(vUv.x - .5));
            float falloff = smoothstep(0., .09, vUv.y) * (1. - smoothstep(.61, 1., vUv.y));
            gl_FragColor = vec4(tint, edge * edge * falloff * strength);
            #include <colorspace_fragment>
          }
        `} />
    </mesh>)}
  </group>
}

export function AirDust({ color, reducedMotion, seed = 412 }: {
  color: string; reducedMotion: boolean; seed?: number
}) {
  const dust = useRef<THREE.Points>(null)
  const coords = useMemo(() => {
    const random = seeded(seed)
    const result = new Float32Array(105 * 3)
    for (let index = 0; index < result.length; index += 3) {
      result[index] = (random() - .5) * 11
      result[index + 1] = .5 + random() * 6
      result[index + 2] = -9 + random() * 13
    }
    return makeBufferGeometry(result)
  }, [seed])
  const sprite = useMemo(() => getGlowTexture(), [])
  useFrame(({ clock }) => {
    if (!dust.current || reducedMotion) return
    dust.current.position.x = Math.sin(clock.elapsedTime * .16) * .35
    dust.current.position.y = Math.sin(clock.elapsedTime * .26) * .15
  })
  return <points ref={dust}>
    <GeometryAttachment geometry={coords} />
    <pointsMaterial color={color} map={sprite} size={.09} opacity={.45} transparent depthWrite={false}
      blending={THREE.AdditiveBlending} />
  </points>
}
