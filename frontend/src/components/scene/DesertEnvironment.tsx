import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { makeSkyUniforms, skyFragment, skyVertex } from './DesertSky'
import { useWalkTiles } from './walkBatches'
import { makeSandSurface } from './SandSurface'
import { DUNE_EXTENT, duneHeight, duneSegments } from '../../lib/dunes'
import { emitSandBurst } from '../../lib/sandBurst'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { NightConstellations } from './Observatory'
import { skyLight, stormIntensity } from '../../lib/storm'
import { LensSky } from './LensSky'
import { DesertNightStars } from './DesertNightStars'
import { useObservatory } from '../../store/useObservatory'
import { ENCOUNTERS, type ExpeditionRegionId } from '../../data/expedition'
import { useExpedition } from '../../store/useExpedition'

const STORY_LIGHT: Record<ExpeditionRegionId, number> = { gate: 0, archive: .018, oasis: .58, dune: .009 }

const reflectionLights = <>
  <color attach="background" args={['#241b14']} />
  <Lightformer form="rect" intensity={0.9} color="#ffb38a" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
  <Lightformer form="circle" intensity={3} color="#ffd9a0" position={[-6, 1.5, -9]} scale={[3.5, 3.5, 1]} />
  <Lightformer form="rect" intensity={0.5} color="#7a8aa0" position={[7, 2, 6]} rotation-y={-Math.PI / 3} scale={[8, 4, 1]} />
</>

/** Mantém o reflexo das armas no mesmo contexto durante as trocas de sala. */
export function DesertReflections({ enabled }: { enabled: boolean }) {
  const scene = useThree((s) => s.scene)
  const invalidate = useThree((s) => s.invalidate)
  const lighting = useMemo(() => new THREE.Scene(), [])

  useLayoutEffect(() => {
    if (!enabled) return
    const previous = scene.environment
    const intensity = scene.environmentIntensity
    const reflection = lighting.environment
    scene.environment = reflection
    invalidate()
    return () => {
      scene.environmentIntensity = intensity
      if (scene.environment === reflection) scene.environment = previous
    }
  }, [enabled, invalidate, lighting, scene])

  return <Environment scene={lighting} resolution={64} frames={1}>{reflectionLights}</Environment>
}

// ── Ciclo dia/noite ──────────────────────────────────────────────────────────
// O sol viaja num arco fixo de azimute (o mesmo do pôr do sol original) e o
// ciclo começa exatamente no pôr do sol — a identidade da cena — rumo à noite.
// Tudo é mutado imperativamente no useFrame (idioma R3F): zero re-render.

/** Segundos por dia completo (pôr do sol → noite → dia → pôr do sol). */
const DAY_LENGTH = 240

/** Azimute do arco solar (direção xz do pôr do sol original, normalizada). */
const SUN_AXIS = new THREE.Vector3(-0.55, 0, -0.82).normalize()

/** Elevação máxima do sol ao meio-dia (radianos). */
const MAX_ELEVATION = 0.9

/** Fase inicial: elevação ~0.08 (pôr do sol original) descendo pra noite. */
const PHASE0 = Math.PI - Math.asin(0.08 / MAX_ELEVATION)

/** Direção do sol pra fração do dia [0..1) — escreve em `out` (sem alocar). */
function sunDirectionAt(frac: number, out: THREE.Vector3) {
  const theta = MAX_ELEVATION * Math.sin(Math.PI * 2 * frac + PHASE0)
  const c = Math.cos(theta)
  return out.set(SUN_AXIS.x * c, Math.sin(theta), SUN_AXIS.z * c)
}

/** Lua fixa no céu oposto ao pôr do sol — só aparece quando a noite fecha. */
const MOON_DIRECTION = new THREE.Vector3(0.55, 0.5, 0.82).normalize()

const PALETTE = {
  sunWarm: new THREE.Color('#ff9850'),
  sunDay: new THREE.Color('#fff4d9'),
  hemiSkySunset: new THREE.Color('#ffe9cf'),
  hemiSkyDay: new THREE.Color('#d1e1f4'),
  hemiSkyNight: new THREE.Color('#8da9eb'),
  hemiGroundSunset: new THREE.Color('#ba7b64'),
  hemiGroundDay: new THREE.Color('#af9c88'),
  hemiGroundNight: new THREE.Color('#534b79'),
  fogSunset: new THREE.Color('#e79867'),
  fogDay: new THREE.Color('#c1c5cb'),
  fogNight: new THREE.Color('#344471'),
  sandDay: new THREE.Color('#fffaf2'),
  sandNight: new THREE.Color('#a0afe8'),
  ambientDay: new THREE.Color('#fff6eb'),
  ambientNight: new THREE.Color('#97b0ed'),
}

function useDuneGeometry(segments: number) {
  return useMemo(() => {
    const geo = new THREE.PlaneGeometry(DUNE_EXTENT, DUNE_EXTENT, segments, segments)
    const pos = geo.attributes.position
    const colors = new Float32Array(pos.count * 3)
    const shade = new THREE.Color()
    const sandLow = new THREE.Color('#a98164')
    const sandHigh = new THREE.Color('#ffdaa6')
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const y = pos.getY(i)
      // O plano vira o chão rodando -90° em X, então y do plano = -z do mundo
      pos.setZ(i, duneHeight(x, -y))
      const variation = 0.52 + Math.sin(x * .082 + y * .035) * .23 + Math.cos(y * .11) * .14 + Math.sin(x * .17 + y * .37) * .089
      shade.lerpColors(sandLow, sandHigh, variation)
      shade.toArray(colors, i * 3)
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return geo
  }, [segments])
}

export function DesertEnvironment() {
  const quality = useExperienceSettings((s) => s.quality)
  const timeOfDay = useExperienceSettings((s) => s.timeOfDay)
  const skyChapter = useObservatory((s) => s.viewing)
  const lookingAtSky = skyChapter !== null
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const cinematic = quality === 'cinematic'
  const storyLight = useExpedition((s) => {
    if (s.free || !s.started) return null
    if (s.overlook) return .012
    if (!s.active) return null
    if (s.active === 'chosen' && s.answers.chosen !== undefined) return s.answers.chosen === 0 ? .18 : 0
    return STORY_LIGHT[ENCOUNTERS[s.active].region]
  })
  const light = useRef(storyLight ?? 0)
  const dunes = useDuneGeometry(duneSegments(cinematic))
  const ground = useWalkTiles(dunes, 22)
  const sandTexture = useMemo(() => makeSandSurface(), [])
  const sandRef = useRef<THREE.MeshStandardMaterial>(null)
  useEffect(() => () => dunes.dispose(), [dunes])
  useEffect(() => () => sandTexture.dispose(), [sandTexture])

  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const moonLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiRef = useRef<THREE.HemisphereLight>(null)
  const ambientRef = useRef<THREE.AmbientLight>(null)
  const starsRef = useRef<THREE.Group>(null)
  const sunDir = useMemo(() => new THREE.Vector3(), [])
  const fogScratch = useMemo(() => new THREE.Color(), [])

  const skyRef = useRef<THREE.ShaderMaterial>(null)
  const sky = useMemo(() => makeSkyUniforms(sunDir, MOON_DIRECTION), [sunDir])
  useEffect(() => () => sky.weather.value.dispose(), [sky])

  // ?tod=0..1 congela a hora do dia (0 = pôr do sol, 0.25 = noite, 0.75 = dia)
  // — deep-link de verificação, mesma ideia do ?focus.
  const todOverride = useMemo(() => {
    const raw = new URLSearchParams(window.location.search).get('tod')
    if (raw === null) return null
    const n = Number(raw)
    return Number.isFinite(n) ? THREE.MathUtils.clamp(n, 0, 1) : null
  }, [])

  useFrame(({ clock, scene }, delta) => {
    const selectedTime = timeOfDay === 'night' ? 0.25 : timeOfDay === 'day' ? 0.75 : 0
    const freeTime = timeOfDay === 'cycle' && !reducedMotion ? (.93 + clock.elapsedTime / DAY_LENGTH) % 1 : selectedTime
    const goal = lookingAtSky ? .25 : todOverride ?? storyLight ?? freeTime
    if (lookingAtSky || storyLight === null || reducedMotion || todOverride !== null) light.current = goal
    else {
      const arc = ((goal - light.current + 1.5) % 1) - .5
      light.current = (light.current + arc * (1 - Math.exp(-3 * delta)) + 1) % 1
    }
    const frac = light.current
    sunDirectionAt(frac, sunDir)
    const y = sunDir.y
    const day = THREE.MathUtils.smoothstep(y, -0.04, 0.25) // 0 noite → 1 dia
    const night = 1 - THREE.MathUtils.smoothstep(y, -0.12, 0) // 1 noite fechada
    const gold = 1 - THREE.MathUtils.smoothstep(y, 0.08, 0.5) // 1 hora dourada

    // Character ink shares the key light with the sky, including the moonrise.
    const key = skyLight.direction
    key.x = THREE.MathUtils.lerp(sunDir.x, MOON_DIRECTION.x, night)
    key.y = THREE.MathUtils.lerp(sunDir.y, MOON_DIRECTION.y, night)
    key.z = THREE.MathUtils.lerp(sunDir.z, MOON_DIRECTION.z, night)
    skyLight.night = night
    skyLight.lamps = 1 - THREE.MathUtils.smoothstep(y, -.01, .21)
    const field = skyRef.current?.uniforms
    if (field) {
      field.noon.value = 1 - gold
      field.night.value = night
      field.dust.value = reducedMotion ? 0 : stormIntensity.value
      if (!reducedMotion) field.drift.value = (field.drift.value + .0017 * Math.min(delta,.1)) % 100
    }

    // Reduce the static copper reflection at moonrise. Keep enough cool fill
    // on the terrain for unread marks and footprints to remain legible.
    scene.environmentIntensity = THREE.MathUtils.lerp(.85, .19, night)
    sandRef.current?.color.lerpColors(PALETTE.sandDay, PALETTE.sandNight, night)
    const sun = sunLightRef.current
    if (sun) {
      sun.position.copy(sunDir).multiplyScalar(70)
      sun.intensity = (2.55 + gold * .81) * day
      sun.color.lerpColors(PALETTE.sunWarm, PALETTE.sunDay, 1 - gold)
    }
    if (moonLightRef.current) moonLightRef.current.intensity = 1.35 * night

    const hemi = hemiRef.current
    if (hemi) {
      hemi.color.lerpColors(PALETTE.hemiSkySunset, PALETTE.hemiSkyDay, 1 - gold)
      hemi.color.lerp(PALETTE.hemiSkyNight, night)
      hemi.groundColor.lerpColors(PALETTE.hemiGroundSunset, PALETTE.hemiGroundDay, 1 - gold)
      hemi.groundColor.lerp(PALETTE.hemiGroundNight, night)
      hemi.intensity = THREE.MathUtils.lerp(1.07 + .1 * (1 - gold), .91, night)
    }
    const ambient = ambientRef.current
    if (ambient) {
      ambient.intensity = .31 + .19 * night
      ambient.color.lerpColors(PALETTE.ambientDay, PALETTE.ambientNight, night)
    }

    if (scene.fog instanceof THREE.Fog) {
      fogScratch.lerpColors(PALETTE.fogSunset, PALETTE.fogDay, 1 - gold)
      fogScratch.lerp(PALETTE.fogNight, night)
      scene.fog.color.copy(fogScratch)
    }

    // céu já está escuro nesse limiar — o pop das estrelas fica invisível
    if (starsRef.current) starsRef.current.visible = y < -0.02
  })

  return (
    <>
      {skyChapter && <><LensSky chapter={skyChapter} /><NightConstellations /></>}
      <mesh visible={!lookingAtSky} name="Céu do deserto" frustumCulled={false} renderOrder={90} raycast={() => null}>
        <boxGeometry args={[2,2,2]} />
        <shaderMaterial ref={skyRef} uniforms={sky} vertexShader={skyVertex} fragmentShader={skyFragment}
          toneMapped={false} side={THREE.BackSide} depthWrite={false} />
      </mesh>

      {/* Estrelas só visíveis com o sol bem abaixo do horizonte */}
      <group ref={starsRef} visible={false}>
        {!lookingAtSky && <><NightConstellations /><DesertNightStars count={cinematic ? 2600 : 1300} moon={MOON_DIRECTION} /></>}
      </group>

      {/* Sol: luz quente e rasante no poente, branca e alta ao meio-dia */}
      <directionalLight
        ref={sunLightRef}
        position={[-38.5, 5.6, -57.4]}
        intensity={2.4}
        color="#ff9a5a"
        castShadow
        shadow-mapSize={cinematic ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-45}
        shadow-camera-right={45}
        shadow-camera-top={45}
        shadow-camera-bottom={-45}
        shadow-camera-far={200}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      {/* Luar azulado, sem sombra (só o sol projeta) */}
      <directionalLight
        ref={moonLightRef}
        position={MOON_DIRECTION.clone().multiplyScalar(70).toArray()}
        intensity={0}
        color="#aec7ff"
      />
      <hemisphereLight ref={hemiRef} args={['#ffb38a', '#4a3322', 0.55]} />
      <ambientLight ref={ambientRef} intensity={0.12} />

      {/* Clique raso na areia (sem arrasto de órbita) volta pra visão geral
          e levanta um jato de poeira no ponto tocado */}
      <mesh
        ref={ground} geometry={dunes}
        visible={!lookingAtSky}
        rotation-x={-Math.PI / 2}
        receiveShadow
        onClick={(e) => {
          if (e.delta < 4) {
            useShrineStore.getState().clearSelection()
            if (!reducedMotion) emitSandBurst(e.point)
          }
        }}
      >
        <meshStandardMaterial ref={sandRef} vertexColors roughness={.96} metalness={0}
          map={sandTexture} bumpMap={sandTexture} bumpScale={.012} />
      </mesh>
    </>
  )
}
