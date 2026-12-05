import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { getGlowTexture, getSparkTexture } from '../../../lib/particleTextures'
import { chamberRandom } from './chamberTextures'

const TAU = Math.PI * 2

const skyVertex = `
varying vec3 positionInWorld;
void main() {
  positionInWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const skyFragment = `
varying vec3 positionInWorld;
void main() {
  vec3 dir = normalize(positionInWorld);
  float horizon = exp(-abs(dir.y + .06) * 6.0);
  vec3 hue = mix(vec3(.007, .014, .032), vec3(.038, .054, .092), horizon);
  float latitude = dot(dir, normalize(vec3(-.33, .86, .25)));
  float cloud = .62 + .24 * sin(dir.x * 13.0 + sin(dir.z * 12.0)) + .14 * sin(dir.z * 27.0);
  float band = exp(-pow((latitude + .042 * sin(dir.x * 5.0)) * 6.0, 2.0));
  hue += vec3(.035, .027, .056) * band * cloud * smoothstep(-.25, .4, dir.y);
  gl_FragColor = vec4(hue, 1.0);
  #include <colorspace_fragment>
}`

export function ChamberSky() {
  const texture = useMemo(() => getSparkTexture(), [])
  const glow = useMemo(() => getGlowTexture(), [])
  const stars = useMemo(() => {
    const random = chamberRandom(5105)
    const positions: number[] = []
    const colors: number[] = []
    const star = new THREE.Color()
    const hues = ['#bed4ec', '#ecd8bb', '#aec3dc', '#e8eef0']
    for (let i = 0; i < 1200; i++) {
      const azimuth = random() * TAU
      const altitude = -.048 + random() ** 1.45 * Math.PI * .52
      const radius = 48
      positions.push(
        Math.sin(azimuth) * Math.cos(altitude) * radius,
        Math.sin(altitude) * radius,
        Math.cos(azimuth) * Math.cos(altitude) * radius,
      )
      star.set(hues[i % hues.length]).multiplyScalar(.30 + random() ** 3 * 1.5)
      star.toArray(colors, colors.length)
    }
    return { positions: new Float32Array(positions), colors: new Float32Array(colors) }
  }, [])

  return <group name="Céu do deserto além das arcadas">
    <mesh>
      <sphereGeometry args={[64, 32, 20]} />
      <shaderMaterial side={THREE.BackSide} vertexShader={skyVertex} fragmentShader={skyFragment} depthWrite={false} toneMapped={false} />
    </mesh>
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[stars.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[stars.colors, 3]} />
      </bufferGeometry>
      <pointsMaterial vertexColors size={.27} transparent opacity={.84} map={texture} depthWrite={false}
        toneMapped={false} fog={false} blending={THREE.AdditiveBlending} />
    </points>
    <mesh position={[-24, 9.6, -36.5]}>
      <sphereGeometry args={[1.19, 28, 16]} />
      <meshBasicMaterial color="#f5deb9" toneMapped={false} fog={false} />
    </mesh>
    <sprite position={[-24.4, 9.76, -37.1]} scale={[7.4, 7.4, 1]}>
      <spriteMaterial map={glow} color="#dcc39d" transparent opacity={.24} depthWrite={false}
        fog={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </sprite>
    <HorizonDunes radius={36} color="#363c54" profile={1.6} />
    <HorizonDunes radius={24} color="#242f42" profile={.4} />
  </group>
}

function HorizonDunes({ radius, color, profile }: { radius: number; color: string; profile: number }) {
  const geometry = useMemo(() => {
    const vertices: number[] = []
    const indices: number[] = []
    for (let step = 0; step <= 128; step++) {
      const rotation = step * TAU / 128
      const slope = Math.sin(rotation * 3 + profile) * 1.52 + Math.sin(rotation * 7 + 1.4) * .49
      const x = Math.sin(rotation) * radius
      const z = Math.cos(rotation) * radius
      vertices.push(x, -9, z, x, profile + slope, z)
      if (step > 0) indices.push(step * 2 - 2, step * 2, step * 2 - 1, step * 2 - 1, step * 2, step * 2 + 1)
    }
    return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) }
  }, [radius, profile])
  return <mesh>
    <bufferGeometry>
      <bufferAttribute attach="attributes-position" args={[geometry.vertices, 3]} />
      <bufferAttribute attach="index" args={[geometry.indices, 1]} />
    </bufferGeometry>
    <meshBasicMaterial color={color} side={THREE.DoubleSide} toneMapped={false} fog={false} />
  </mesh>
}

export function ProcessionLight({ shared, reducedMotion }: { shared: boolean; reducedMotion: boolean }) {
  const path = useRef<THREE.InstancedMesh>(null)
  const tint = useRef<THREE.MeshStandardMaterial>(null)
  const markerCount = 26
  useLayoutEffect(() => {
    const brass = path.current
    if (!brass) return
    const piece = new THREE.Object3D()
    for (let i = 0; i < markerCount; i++) {
      const turn = i % 2 === 0 ? -1 : 1
      const step = Math.floor(i / 2)
      piece.position.set(turn * (1.16 + Math.sin(step * .38) * .20), .045, 1.24 + step * .64)
      piece.rotation.y = turn * (.12 * Math.cos(step * .38))
      piece.scale.set(.088, .018, .34)
      piece.updateMatrix()
      brass.setMatrixAt(i, piece.matrix)
    }
    brass.instanceMatrix.needsUpdate = true
    brass.computeBoundingSphere()
  }, [])

  useFrame((_, delta) => {
    if (!tint.current) return
    const target = shared ? 2.55 : .10
    tint.current.emissiveIntensity = reducedMotion ? target : THREE.MathUtils.damp(tint.current.emissiveIntensity, target, 3.4, delta)
  })

  return <group name="Caminho do sinal até a entrada">
    <instancedMesh ref={path} args={[undefined, undefined, markerCount]}>
      <boxGeometry />
      <meshStandardMaterial ref={tint} color="#a9804d" emissive="#e6ab61" emissiveIntensity={shared && reducedMotion ? 2.55 : .10}
        roughness={.53} metalness={.57} />
    </instancedMesh>
  </group>
}

export function ChamberDust({ verdict, reducedMotion }: { verdict: 'share' | 'archive' | null; reducedMotion: boolean }) {
  const dust = useRef<THREE.Points>(null)
  const glow = useMemo(() => getGlowTexture(), [])
  const positions = useMemo(() => {
    const random = chamberRandom(619)
    const points: number[] = []
    for (let i = 0; i < 104; i++) {
      const azimuth = random() * TAU
      const radius = .6 + random() * 6.7
      points.push(Math.cos(azimuth) * radius, 1 + random() * 6.1, Math.sin(azimuth) * radius - 1.4)
    }
    return new Float32Array(points)
  }, [])
  const time = useRef(0)
  useFrame((_, delta) => {
    if (reducedMotion || !dust.current) return
    time.current += Math.min(delta, .06)
    dust.current.rotation.y = time.current * .019
    dust.current.position.y = Math.sin(time.current * .42) * .18
  })
  return <points ref={dust}>
    <bufferGeometry><bufferAttribute attach="attributes-position" args={[positions, 3]} /></bufferGeometry>
    <pointsMaterial size={.095} map={glow} color={verdict === 'archive' ? '#acdcca' : '#e1bb8c'}
      transparent opacity={verdict === 'share' ? .52 : .32} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
  </points>
}
