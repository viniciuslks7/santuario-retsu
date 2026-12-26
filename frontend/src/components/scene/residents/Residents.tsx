import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Color, DoubleSide, Group, MathUtils, Mesh, MeshBasicMaterial, ShaderMaterial } from 'three'
import { ENCOUNTER_IDS, type EncounterId } from '../../../data/expedition'
import { residents } from '../../../data/residents'
import { getGlowTexture } from '../../../lib/particleTextures'
import { assetUrl } from '../../../lib/assetUrl'
import { duneSegments, duneSurfaceHeight } from '../../../lib/dunes'
import { gustStrength, skyLight, stormIntensity } from '../../../lib/storm'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { useFreeWalk } from '../../../store/useFreeWalk'
import { trailMemories } from '../../../data/trailVoices'
import { usePathChoices } from '../../../store/usePathChoices'
import { keepsake } from './keepsake'
import { useTrail } from '../../../store/useTrail'
import { faceInk, faceMesh } from './face'
import { carryWeapon } from './mesh'
import { outfit, sleeve } from './costume'

// Three ink values, a fine rim and a cool fill keep the silhouettes readable at moonrise.
function celMaterial() {
  return new ShaderMaterial({
    vertexColors: true, side: DoubleSide, toneMapped: false,
    uniforms: { night: { value: 0 } },
    vertexShader: `
      varying vec3 pigment;
      varying vec3 n;
      varying vec3 eye;
      void main(){
        vec4 p = modelViewMatrix * vec4(position, 1.);
        eye = -p.xyz;
        n = normalMatrix * normal;
        pigment = color;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 pigment;
      varying vec3 n;
      varying vec3 eye;
      uniform float night;
      void main(){
        vec3 normal = normalize(n);
        float key = dot(normal, normalize(vec3(-.56,.82,.42)));
        float ink = .48 + .34 * smoothstep(-.11,-.085,key) + .21 * smoothstep(.51,.55,key);
        float rim = smoothstep(.045,.20,abs(dot(normal,normalize(eye))));
        vec3 shade = mix(vec3(1.04,.96,.9), vec3(.47,.57,.78),night);
        gl_FragColor = vec4(mix(vec3(.012,.009,.018),pigment * shade * ink,rim),1.);
        #include <colorspace_fragment>
      }`,
  })
}

function Resident({ id, x, z, yaw }: { id: EncounterId; x: number; z: number; yaw: number }) {
  const style = residents[id]
  const { scene } = useGLTF(assetUrl('models/' + id + '.glb'))
  const reduced = useExperienceSettings(s => s.reducedMotion)
  const segments = useExperienceSettings(s => duneSegments(s.quality === 'cinematic'))
  const root = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const head = useRef<Group>(null)
  const sleeveL = useRef<Group>(null)
  const sleeveR = useRef<Group>(null)
  const scarves = useRef<Mesh>(null)
  const choices = usePathChoices(s => s.choices)
  const remembered = trailMemories(id,choices).length > 0
  const gift = useMemo(() => keepsake(id,choices), [id,choices])
  useEffect(() => () => gift?.dispose(), [gift])
  const offered = useRef<Mesh>(null)
  const flame = useMemo(() => id === 'chosen' && gift ? getGlowTexture() : null, [id,gift])
  const phase = ENCOUNTER_IDS.indexOf(id) * 1.37
  const shapes = useMemo(() => ({
    ...outfit(id), left: sleeve(id,-1), right: sleeve(id,1), face: faceMesh(), weapon: carryWeapon(scene),
    open: faceInk(id,false), shut: faceInk(id,true), material: celMaterial(),
  }), [id, scene])
  useEffect(() => () => {
    for (const part of Object.values(shapes)) part?.dispose()
  }, [shapes])
  const face = useRef<Mesh>(null)
  const broad = id === 'iwao' || id === 'ranmaru' || id === 'raizo'
  const shoulder = broad ? .245 : .207
  const faceColor = useMemo(() => new Color('#abadc6'), [])
  useFrame(({ camera, clock }, delta) => {
    if (!root.current || !torso.current || !head.current || !sleeveL.current || !sleeveR.current) return
    const dx = camera.position.x - x, dz = camera.position.z - z
    const range = Math.hypot(dx, dz)
    root.current.visible = range > .53 && range < 31
    if (!root.current.visible) return
    const t = reduced ? 0 : clock.elapsedTime
    const breath = reduced ? 0 : Math.sin(t*2.08+phase)
    const beat = reduced ? 0 : .5 + .5 * Math.sin(t*1.45+phase)
    const attentive = 1 - MathUtils.smoothstep(range, 2.2, 6)
    const relative = Math.atan2(dx,dz) - yaw
    const look = Math.atan2(Math.sin(relative),Math.cos(relative)) * attentive
    const turn = MathUtils.clamp(look, -1.16, 1.16)
    const ease = reduced ? 1 : 1 - Math.exp(-6 * delta)
    root.current.rotation.y += (yaw + turn*.43 - root.current.rotation.y) * ease
    head.current.rotation.y += (turn*.57 - head.current.rotation.y) * ease
    const welcome = remembered ? attentive : 0
    head.current.rotation.z = (id === 'haruki' ? .11 : -.058) * welcome
    head.current.rotation.x = welcome * .068 * beat + (1-attentive)*(id === 'haruki' ? .42 : .12) - .075*attentive + breath*.022
    const gardening = id === 'mizuki' || id === 'haruki'
    torso.current.rotation.x = (gardening ? .28 + beat*.14 : .028) * (1-attentive) + breath*.008 + .07*welcome*beat
    torso.current.position.y = .932 + breath*.006
    const left = gift ? -.74 - .55*attentive - .07*beat : id === 'iwao' ? -.72 : -.17 - .08*beat - welcome*.33
    sleeveL.current.rotation.x = left
    if (offered.current) offered.current.rotation.x = -left - .12
    sleeveL.current.rotation.z = gift ? -.18 : -.12
    sleeveR.current.rotation.x = gardening ? -.92 - beat*.38 : id === 'setsuna' ? -.94 - .19*beat
      : id === 'tsumugi' ? -.81 - .51*beat : id === 'chosen' ? -.42 - .36*attentive : -.18 - .12*beat
    if (id === 'mizuki' && choices.saucer !== undefined) {
      sleeveR.current.rotation.x += choices.saucer === 0 ? -.19 * beat : .25
    }
    sleeveR.current.rotation.z = gardening ? .24 : .085
    if (scarves.current) scarves.current.rotation.z = reduced ? 0 : (.14*gustStrength(t)+stormIntensity.value*.25)*Math.sin(t*2.5+phase)
    shapes.material.uniforms.night.value = skyLight.night
    const surface = face.current?.material
    if (surface instanceof MeshBasicMaterial) {
      surface.map = !reduced && (t + phase) % 4.28 < .125 ? shapes.shut : shapes.open
      surface.color.setRGB(1,1,1).lerp(faceColor,skyLight.night*.78)
    }
  })
  return <group ref={root} name={'Retsu · ' + id} position={[x,duneSurfaceHeight(x,z,segments),z]} rotation-y={yaw} scale={style.height}>
    <mesh position-y={.026} rotation-x={-Math.PI/2} scale={[.42,.29,1]}>
      <circleGeometry args={[1,24]} /><meshBasicMaterial color="#382621" transparent opacity={.39} depthWrite={false}/>
    </mesh>
    <mesh geometry={shapes.legs} material={shapes.material} castShadow />
    <group ref={torso} position-y={.932}>
      <mesh geometry={shapes.body} material={shapes.material} castShadow />
      <mesh geometry={shapes.weapon} material={shapes.material} position={[-.115,.275,-.254]} rotation={[.13,0,-.58]} />
      <group ref={head} position={[0,.801,.015]}>
        <mesh geometry={shapes.head} material={shapes.material} castShadow />
        <mesh ref={face} geometry={shapes.face}><meshBasicMaterial map={shapes.open} toneMapped={false} /></mesh>
      </group>
      {shapes.train && <mesh ref={scarves} position={[0,.539,-.165]} geometry={shapes.train} material={shapes.material} />}
      <group ref={sleeveL} position={[-shoulder,.468,0]} rotation-z={-.12}>
        <mesh geometry={shapes.left} material={shapes.material} castShadow />
        {gift && <mesh ref={offered} geometry={gift} material={shapes.material} position={[-.012,-.612,.157]}>
          {flame && <sprite position={[0,-.167,.084]} scale={[.37,.39,1]}>
            <spriteMaterial map={flame} color="#ffca76" toneMapped={false} opacity={.93} depthWrite={false} />
          </sprite>}
        </mesh>}
      </group>
      <group ref={sleeveR} position={[shoulder,.468,0]}>
        <mesh geometry={shapes.right} material={shapes.material} castShadow />
        {id === 'mizuki' && <group position={[.046,-.606,.155]} rotation-x={.76}>
          <mesh position={[.044,-.088,0]}><sphereGeometry args={[.132,16,12]} /><meshStandardMaterial color="#51988b" roughness={.33} metalness={.38} /></mesh>
          {[-.122,-.11,-.05].map(y => <mesh key={y} position={[.044,y,0]} rotation-x={Math.PI/2}>
            <torusGeometry args={[.13,.005,5,20]} /><meshStandardMaterial color="#e3be75" />
          </mesh>)}
          <mesh position-y={.026}><torusGeometry args={[.069,.012,6,16]} /><meshStandardMaterial color="#e3be75" /></mesh>
          <mesh position={[.061,-.019,.104]} rotation-x={1.1}><cylinderGeometry args={[.028,.051,.165,10]} /><meshStandardMaterial color="#b99660" /></mesh>
        </group>}
      </group>
    </group>
  </group>
}

function Neighbourhood({ id }: { id: EncounterId }) {
  const { at: [x,z], yaw } = residents[id]
  const camera = useThree(s => s.camera)
  const [near, setNear] = useState(() => Math.hypot(camera.position.x-x,camera.position.z-z) < 32)
  useFrame(() => {
    const distance = Math.hypot(camera.position.x-x,camera.position.z-z)
    if (!near && distance < 33) setNear(true)
    else if (near && distance > 39) setNear(false)
  })
  return near ? <Resident id={id} x={x} z={z} yaw={yaw} /> : null
}

export function Residents() {
  const free = useFreeWalk(s => s.active)
  const leg = useTrail(s => s.leg)
  if (free) return <>{ENCOUNTER_IDS.map(id => <Neighbourhood key={id} id={id} />)}</>
  if (!leg || leg.destination.kind !== 'meet') return null
  return <Neighbourhood key={leg.destination.id} id={leg.destination.id} />
}
