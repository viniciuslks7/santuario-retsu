import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { duneHeight, duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { MAP_POSITIONS } from '../../lib/mapPosition'
import { getGlowTexture } from '../../lib/particleTextures'
import { useInvestigations } from '../../store/useInvestigations'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { SceneryInstances, type SceneryPiece } from './SceneryInstances'

const gateY = duneHeight(...MAP_POSITIONS.gate)
const signalOrigins: SceneryPiece[] = [
  { position: [-2.45, gateY + 3.13, 23.05] },
  { position: [-.94, gateY + 2.02, 23.78] },
  { position: [2.52, gateY + 2.5, 23.07] },
]
const signalShells = signalOrigins.map(({ position: [x, y, z] }): SceneryPiece => ({ position: [x, y, z - .15] }))
const signalLenses = signalOrigins.map(({ position: [x, y, z] }): SceneryPiece => ({ position: [x, y, z + .183] }))
const signalSupports = signalOrigins.map(({ position: [x, y, z] }): SceneryPiece => ({
  position: [x, (duneHeight(x, z) + y) * .5, z - .24],
  scale: [1, y - duneHeight(x, z), 1],
}))
const lightEdges = signalOrigins.map(({ position }: SceneryPiece, i) => {
  const start = new THREE.Vector3(...position)
  const direction = new THREE.Vector3([-.18, .02, .16][i], [.53, -.3, -.03][i], 1).normalize()
  const length = [5.2, 4.3, 6.2][i]
  return {
    position: start.addScaledVector(direction, length / 2 + .08), length,
    rotation: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), direction),
  }
})

function GateSignals() {
  const texture = useMemo(() => getGlowTexture(), [])
  return <group name="Faróis da Vigília no portão">
    <SceneryInstances pieces={signalSupports} castShadow>
      <boxGeometry args={[.12, 1, .12]} />
      <meshStandardMaterial color="#594737" roughness={.79} />
    </SceneryInstances>
    <SceneryInstances pieces={signalShells} castShadow>
      <boxGeometry args={[.54, .47, .26]} />
      <meshStandardMaterial color="#89744d" metalness={.56} roughness={.62} />
    </SceneryInstances>
    <SceneryInstances pieces={signalOrigins}>
      <sphereGeometry args={[.185, 10, 6]} />
      <meshStandardMaterial color="#fedd94" emissive="#ffa548" emissiveIntensity={2} />
    </SceneryInstances>
    <SceneryInstances pieces={signalLenses}>
      <circleGeometry args={[.122, 16]} /><meshBasicMaterial color="#ffda94" toneMapped={false} />
    </SceneryInstances>
    {lightEdges.map(({ position, rotation, length }, index) => <group key={index}>
      <sprite position={signalLenses[index].position} scale={[1.7, 1.7, 1]}>
        <spriteMaterial map={texture} color="#ffd58f" opacity={.74} depthWrite={false} />
      </sprite>
      <mesh position={position} quaternion={rotation}>
        <cylinderGeometry args={[.15, .87, length, 24, 1, true]} />
        <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending}
          vertexShader={`varying vec2 vUv; varying vec3 view; varying vec3 normalView;
            void main(){ vUv=uv; vec4 p=modelViewMatrix*vec4(position,1.); view=-p.xyz;
              normalView=normalMatrix*normal; gl_Position=projectionMatrix*p; }`}
          fragmentShader={`varying vec2 vUv; varying vec3 view; varying vec3 normalView;
            void main(){float fade=sin(vUv.y*3.14159);
              float core=pow(abs(dot(normalize(view),normalize(normalView))),1.8);
              gl_FragColor=vec4(1.,.65,.30,.10*core*fade*fade); }`} />
      </mesh>
    </group>)}
  </group>
}

function RouteNotice({ shared }: { shared: boolean }) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 384
    canvas.height = 256
    const context = canvas.getContext('2d')!
    const paper = context.createLinearGradient(0, 0, 310, 256)
    paper.addColorStop(0, '#f0d7a5')
    paper.addColorStop(.55, '#ccad76')
    paper.addColorStop(1, '#b78b56')
    context.fillStyle = paper
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.lineWidth = 3
    context.strokeStyle = '#855e3d'
    context.strokeRect(17, 17, 350, 222)
    context.font = 'bold 18px Georgia'
    context.fillStyle = '#453a29'
    context.fillText('CAMINHO DA NASCENTE', 35, 51)
    context.setLineDash([5, 7])
    context.strokeStyle = '#865236'
    context.beginPath()
    context.moveTo(64, 174)
    context.bezierCurveTo(101, 72, 190, 178, 238, 123)
    context.quadraticCurveTo(276, 92, 322, 103)
    context.stroke()
    context.setLineDash([])
    context.font = '23px Georgia'
    const symbols = [['◆', 51, 187], ['≈', 197, 154], ['✦', 302, 113]] as const
    for (const [symbol, x, y] of symbols) context.fillText(symbol, x, y)
    context.fillStyle = '#7e5e43'
    context.fillRect(39, 213, 129, 2)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    return texture
  }, [])
  useEffect(() => () => map.dispose(), [map])
  const x = shared ? 4.67 : -28.2
  const z = shared ? 23.45 : -14.8
  return <group name={shared ? 'Cópia dos viajantes' : 'Mesa de cópia aberta'} position={[x, duneHeight(x, z), z]} rotation-y={shared ? -.19 : .44}>
    {[-.63, .63].map((offset) => <mesh key={offset} position={[offset, 1, 0]} castShadow>
      <boxGeometry args={[.13, 2.1, .15]} /><meshStandardMaterial color="#62432e" roughness={.88} />
    </mesh>)}
    <mesh position-y={1.66} rotation-x={-.09} castShadow>
      <boxGeometry args={[1.68, 1.08, .12]} /><meshStandardMaterial color="#63574a" roughness={.83} />
    </mesh>
    <mesh position={[0, 1.66, .067]} rotation-x={-.09}>
      <planeGeometry args={[1.45, .95]} /><meshStandardMaterial map={map} roughness={.91} />
    </mesh>
    <mesh position={[0, 2.275, 0]} rotation-z={Math.PI / 2}>
      <cylinderGeometry args={[.1, .1, 1.78, 6]} /><meshStandardMaterial color="#796745" roughness={.65} metalness={.44} />
    </mesh>
  </group>
}

const basinProfile = [[.008, 0], [.3, 0], [.42, .075], [.61, .295], [.64, .34], [.58, .375], [.516, .326], [.37, .138], [.008, .125]]
  .map(([radius, height]) => new THREE.Vector2(radius, height))

function SpringChannel({ reducedMotion }: { reducedMotion: boolean }) {
  const cinematic = useExperienceSettings((s) => s.quality === 'cinematic')
  const { geometry, uniforms, bankStones, basin, intake } = useMemo(() => {
    const heightAt = (x: number, z: number) => duneSurfaceHeight(x, z, duneSegments(cinematic))
    const centerZ = (t: number) => 12.8 + Math.sin(t * 3.1) * .68 + t * 1.2
    const positions = [], uv = [], indices = []
    for (let i = 0; i <= 48; i++) {
      const t = i / 48
      const x = 26.75 - t * 5.1
      const center = centerZ(t)
      for (const side of [-1, 1]) {
        const z = center + side * .38
        positions.push(x, heightAt(x, z) + .125, z)
        uv.push(t, (side + 1) / 2)
      }
      if (i < 48) indices.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 3, i * 2 + 2, i * 2)
    }
    const bankStones = Array.from({ length: 32 }, (_, index): SceneryPiece => {
      const t = Math.floor(index / 2) / 15
      const x = 26.75 - t * 5.1
      const z = centerZ(t) + (index % 2 ? .48 : -.48)
      return { position: [x, heightAt(x, z) + .13, z], rotation: [0, Math.sin(index * 3) * .23, 0], color: index % 5 ? '#797469' : '#9b8f76' }
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    geometry.setIndex(indices)
    const basinX = 21.25
    const intakeX = 27.02
    return {
      geometry, uniforms: { time: { value: 0 } }, bankStones,
      basin: new THREE.Vector3(basinX, heightAt(basinX, centerZ(1)) - .07, centerZ(1)),
      intake: new THREE.Vector3(intakeX, heightAt(intakeX, 12.63) + .16, 12.63),
    }
  }, [cinematic])
  useEffect(() => () => geometry.dispose(), [geometry])
  useFrame(({ clock }) => { uniforms.time.value = reducedMotion ? 0 : clock.elapsedTime })
  return <group name="Canal da Nascente em funcionamento">
    <SceneryInstances pieces={bankStones} castShadow receiveShadow>
      <boxGeometry args={[.38, .26, .34]} /><meshStandardMaterial roughness={.91} />
    </SceneryInstances>
    <mesh geometry={geometry}>
      <shaderMaterial uniforms={uniforms} side={THREE.DoubleSide}
        vertexShader="varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }"
        fragmentShader={`uniform float time; varying vec2 vUv;
          void main(){
            float ripple=sin(vUv.x*59.-time*4.+sin(vUv.y*9.+vUv.x*20.)*1.4)*.5+.5;
            float flash=pow(ripple,12.)*.28;
            vec3 color=mix(vec3(.035,.13,.12),vec3(.28,.55,.46),sin(vUv.y*3.14159)*.73);
            gl_FragColor=vec4(color+flash*vec3(.8,.97,.88),1.);
            #include <colorspace_fragment>
          }`} />
    </mesh>
    <mesh position={intake} rotation-y={.31} castShadow receiveShadow>
      <boxGeometry args={[.46, .25, .68]} /><meshStandardMaterial color="#847e68" roughness={.89} />
    </mesh>
    <group position={basin}>
      <mesh castShadow receiveShadow>
        <latheGeometry args={[basinProfile, 20]} /><meshStandardMaterial color="#797461" roughness={.91} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={.255} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[.466, 24]} /><meshStandardMaterial color="#679d8e" metalness={.34} roughness={.23} />
      </mesh>
      <mesh position-y={.268} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[.264, .278, 28]} /><meshBasicMaterial color="#b0d4bd" transparent opacity={.62} depthWrite={false} />
      </mesh>
    </group>
  </group>
}

export function DesertAftermath({ reducedMotion }: { reducedMotion: boolean }) {
  const solved = useInvestigations((state) => state.solved)
  const verdict = useInvestigations((state) => state.verdict)
  return <>
    {solved.includes('belfry') && <GateSignals />}
    {solved.includes('palimpsest') && <RouteNotice shared={false} />}
    {solved.includes('cistern') && <SpringChannel reducedMotion={reducedMotion} />}
    {verdict === 'share' && <RouteNotice shared />}
  </>
}
