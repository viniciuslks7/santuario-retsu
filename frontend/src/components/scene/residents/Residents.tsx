import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Group, MathUtils, Mesh } from 'three'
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
import { bendElbow, elbowY, elbowZ, rigSleeve } from './arm'
import { FootShadow } from './FootShadow'
import { celMaterial, faceMaterial } from './ink'
import { gardenJug, sewingThread } from './handwork'
import { stances } from './stances'

function Resident({ id, x, z, yaw }: { id: EncounterId; x: number; z: number; yaw: number }) {
  const style = residents[id]
  const stance = stances[id]
  const { scene } = useGLTF(assetUrl('models/' + id + '.glb'))
  const reduced = useExperienceSettings(s => s.reducedMotion)
  const segments = useExperienceSettings(s => duneSegments(s.quality === 'cinematic'))
  const root = useRef<Group>(null)
  const facing = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const armL = useRef<Mesh>(null)
  const armR = useRef<Mesh>(null)
  const wristL = useRef<Group>(null)
  const wristR = useRef<Group>(null)
  const jug = useRef<Mesh>(null)
  const stitch = useMemo(() => id === 'tsumugi' ? sewingThread() : null, [id])
  useEffect(() => () => stitch?.dispose(), [stitch])
  const arrival = useRef({ near: false, at: -10 })
  const head = useRef<Group>(null)
  const sleeveL = useRef<Group>(null)
  const sleeveR = useRef<Group>(null)
  const scarves = useRef<Mesh>(null)
  const choices = usePathChoices(s => s.choices)
  const remembered = trailMemories(id,choices).length > 0
  const gift = useMemo(() => keepsake(id,choices), [id,choices])
  useEffect(() => () => gift?.dispose(), [gift])
  const vessel = useMemo(() => id === 'mizuki' ? gardenJug(choices) : null, [id,choices])
  useEffect(() => () => vessel?.dispose(), [vessel])
  const holding = Boolean(gift)
  const leftArm = useMemo(() => rigSleeve(sleeve(id,-1,holding)), [id,holding])
  useEffect(() => () => leftArm.dispose(), [leftArm])
  const offered = useRef<Mesh>(null)
  const flame = useMemo(() => id === 'chosen' && gift ? getGlowTexture() : null, [id,gift])
  const phase = ENCOUNTER_IDS.indexOf(id) * 1.37
  const shapes = useMemo(() => {
    const clothes = outfit(id)
    const material = celMaterial(), open = faceInk(id,false)
    return {
      ...clothes, body: carryWeapon(id, scene, clothes.body),
      right: rigSleeve(sleeve(id,1)),
      face: faceMesh(id), complexion: faceMaterial(material, open),
      open, shut: faceInk(id,true), material,
    }
  }, [id, scene])
  useEffect(() => () => {
    for (const part of Object.values(shapes)) part?.dispose()
  }, [shapes])
  const broad = id === 'iwao' || id === 'ranmaru' || id === 'raizo'
  const shoulder = broad ? .245 : .207
  useFrame(({ camera, clock }, delta) => {
    if (!root.current || !facing.current || !torso.current || !head.current || !sleeveL.current || !sleeveR.current) return
    const dx = camera.position.x - x, dz = camera.position.z - z
    const range = Math.hypot(dx, dz)
    root.current.visible = range > .53 && range < 31
    if (!root.current.visible) return
    const t = reduced ? 0 : clock.elapsedTime
    const breath = reduced ? 0 : Math.sin(t*(1.67+phase*.036)+phase)
    const beat = reduced ? .33 : .5 + .5 * Math.sin(t*(1.33+phase*.025)+phase)
    const attentive = 1 - MathUtils.smoothstep(range, 2.4, 6.2)
    const ease = reduced ? 1 : 1 - Math.exp(-6 * delta)
    const relative = Math.atan2(dx,dz) - yaw
    const angle = Math.atan2(Math.sin(relative),Math.cos(relative))
    const look = angle * attentive
    const turn = MathUtils.clamp(look*.56, -.68,.68)
    const facingDelta = yaw + look - turn - facing.current.rotation.y
    facing.current.rotation.y += Math.atan2(Math.sin(facingDelta),Math.cos(facingDelta)) * ease

    // A single acknowledgement on approach. A little hysteresis prevents repeated bows.
    const approach = arrival.current
    if (range < 4.8 && !approach.near) { approach.near = true; approach.at = t }
    if (range > 6.3) approach.near = false
    const salute = reduced ? 0 : Math.sin(Math.PI * MathUtils.clamp((t - approach.at - .22)/1.32,0,1))**2
    // After the greeting, glance once at the memory, then look back up.
    // Work at the jug and spool takes priority over the generic left hand.
    const inspecting = !reduced && approach.near && (holding || jug.current)
    const since = t - approach.at
    const glance = inspecting ? MathUtils.smoothstep(since,1.45,1.98)
      * (1-MathUtils.smoothstep(since,2.36,3.05)) * attentive : 0
    const twist = stance.twist * (.73 + .27 * attentive)
    const watch = id === 'mizuki' ? .145 : id === 'tsumugi' ? 0 : -.174
    const gaze = MathUtils.clamp(turn - twist + watch*glance,-.72,.72)
    head.current.rotation.y += (gaze - head.current.rotation.y) * ease
    const welcome = remembered ? attentive : 0
    const gardening = id === 'mizuki' || id === 'haruki'
    const bending = gardening ? .24 + beat*.10 : id === 'tsumugi' ? .12 : .018
    const bow = salute * (id === 'iwao' || id === 'setsuna' ? .14 : .057)
    const pitch = Math.atan2(camera.position.y - root.current.position.y - style.height*1.72, Math.max(range,1.4))
    head.current.rotation.z = stance.tilt * (.32 + .52*welcome + .41*salute)
    head.current.rotation.x = (1-attentive)*(id === 'haruki' ? .37 : .115) - MathUtils.clamp(pitch,-.19,.26)*attentive + bow*.56 + breath*.013 + .21*glance
    torso.current.rotation.y = twist
    torso.current.rotation.x = bending * (1-attentive) + breath*.008 + bow
    torso.current.rotation.z = breath*.012
    torso.current.position.y = .932 + breath*.005

    // Shoulder and forearm move independently. Objects follow the palm, with the
    // lantern suspended vertically and the water jug tipping from its handle.
    const lift = stance.lift * (glance + .36*salute)
    const left = holding ? -.32 - .29*attentive - lift : id === 'iwao' ? -.15 : -.04 - .05*beat
    const flexL = holding ? -.92 - .14*beat - .1*salute - .39*lift : id === 'iwao' ? -.69 : -.18 - .19*welcome
    sleeveL.current.rotation.set(left,gift ? .17 : .055,gift ? -.13 : -.115,'YXZ')
    bendElbow(armL.current, wristL.current, flexL)
    if (offered.current) {
      offered.current.rotation.x = -left - flexL - .10 + (id === 'chosen' ? (beat-.5)*.15 : .045*breath)
      const hanging = id === 'chosen' || id === 'setsuna' || id === 'haruki'
      const swing = id === 'haruki' ? .156 : .063
      offered.current.rotation.z = hanging ? .13 + (reduced ? 0 : swing*breath) : 0
      offered.current.rotation.y = -twist + (id === 'lara' ? (beat-.5)*.34 : 0) - glance*.16
    }
    const right = gardening ? -.39 - .22*beat : id === 'tsumugi' ? -.38 : id === 'setsuna' ? -.28 : -.055
    const flexR = id === 'haruki' ? -.93 - salute*.7 : id === 'mizuki' ? -.92 + .14*beat
      : id === 'tsumugi' ? -.97 - .51*beat : id === 'setsuna' ? -1.02 - .24*beat
      : id === 'chosen' ? -.59 - .37*attentive : id === 'ranmaru' ? -.26 - .76*salute
      : -.11 - .14*beat - .29*salute
    const reach = id === 'tsumugi' ? -.38*(1-beat) : id === 'setsuna' ? -.24 : id === 'mizuki' ? -.31 : -.04
    sleeveR.current.rotation.set(right,reach,gardening ? .18 : .105,'YXZ')
    bendElbow(armR.current,wristR.current,flexR)
    if (stitch && offered.current && wristR.current) {
      stitch.line.visible = range < 9
      if (stitch.line.visible) stitch.stretch(torso.current,offered.current,wristR.current,t)
    }
    if (jug.current) {
      const pour = choices.saucer === 1 ? .15 : .31 + .54*beat + glance*.21
      jug.current.rotation.set(-right-flexR+pour-.17, -.5, .24)
    }
    if (scarves.current) scarves.current.rotation.z = reduced ? 0 : (.14*gustStrength(t)+stormIntensity.value*.25)*Math.sin(t*2.5+phase)
    shapes.material.uniforms.night.value = skyLight.night
    shapes.material.uniforms.lantern.value = flame ? skyLight.lamps*(.63+beat*.19) : 0
    if (flame && offered.current && skyLight.lamps > 0) {
      offered.current.localToWorld(shapes.material.uniforms.wick.value.set(0,-.167,.084))
    }
    const closed = !reduced && (t + phase) % stance.blinkPeriod < .125
    shapes.complexion.uniforms.portrait.value = closed ? shapes.shut : shapes.open
  })
  return <group ref={root} name={'Retsu · ' + id} position-y={duneSurfaceHeight(x,z,segments)}>
    <FootShadow x={x} z={z} segments={segments} scale={style.height} />
    <group ref={facing} position={[x,0,z]} rotation-y={yaw} scale={style.height}>
      <mesh geometry={shapes.legs} material={shapes.material} castShadow />
      <group ref={torso} position-y={.932}>
        <mesh geometry={shapes.body} material={shapes.material} castShadow />
        <group ref={head} position={[0,.801,.015]}>
          <mesh geometry={shapes.head} material={shapes.material} castShadow />
          <mesh geometry={shapes.face} material={shapes.complexion} />
        </group>
        {shapes.train && <mesh ref={scarves} position={[0,.539,-.165]} geometry={shapes.train} material={shapes.material} />}
        <group ref={sleeveL} position={[-shoulder,.468,0]}>
          <mesh ref={armL} args={[leftArm, shapes.material]} castShadow />
          <group ref={wristL} position={[0,elbowY,elbowZ]}>
            {gift && <mesh ref={offered} geometry={gift} material={shapes.material} position={[-.01,-.601-elbowY,.164-elbowZ]}>
              {flame && <sprite position={[0,-.167,.084]} scale={[.37,.39,1]}>
                <spriteMaterial map={flame} color="#ffca76" toneMapped={false} opacity={.93} depthWrite={false} />
              </sprite>}
            </mesh>}
          </group>
        </group>
        <group ref={sleeveR} position={[shoulder,.468,0]}>
          <mesh ref={armR} args={[shapes.right, shapes.material]} castShadow />
          <group ref={wristR} position={[0,elbowY,elbowZ]}>
            {vessel && <mesh ref={jug} geometry={vessel} material={shapes.material} position={[.022,-.597-elbowY,.148-elbowZ]} />}
          </group>
        </group>
        {stitch && <primitive object={stitch.line} />}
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
