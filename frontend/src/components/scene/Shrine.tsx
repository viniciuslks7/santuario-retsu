import { VotiveTower, CourtSeal } from './landmarks/VotiveTower'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { Html, useCursor } from '@react-three/drei'
import { Artifact } from './Artifact'
import { ArtifactPedestals, PedestalLights } from './ArtifactPedestals'
import { WindBanner } from './WindBanner'
import { useIdleAnimation, useWeaponModel } from './useWeaponModel'
import { ArtifactAura } from './ArtifactAura'
import { useInspectSpin } from './useInspectSpin'
import { ShrineCourt } from './WorldDetails'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useShrineStore } from '../../store/useShrineStore'
import { discoveryCount, useExpedition } from '../../store/useExpedition'
import {
  ARTIFACT_SEEDS,
  CHOSEN_POSITION,
  CHOSEN_SEED,
  pedestalPosition,
} from '../../lib/artifacts'
import { playWeaponChime, playWeaponDraw } from '../../lib/weaponAudio'

/** Monólito central: miniatura da Biblioteca do Fim, levitando sobre runas.
 *  Clicável: abre o lore do clã (GET /api/clan). */
function CentralMonolith() {
  const ref = useRef<THREE.Group>(null)
  const compact = useExperienceSettings(s => s.quality === 'balanced')
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const openClan = useShrineStore((s) => s.openClan)
  const hovered = useShrineStore((s) => s.hoveredSibling === '__clan__')
  useCursor(hovered)

  useFrame(({ clock }) => {
    const t = reducedMotion ? 0 : clock.elapsedTime
    if (ref.current) {
      ref.current.position.y = 4.12 + Math.sin(t * 0.6) * 0.25
      ref.current.rotation.y = t * 0.08
    }
  })

  return (
    <group
      onClick={(e) => {
        e.stopPropagation()
        openClan()
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        useShrineStore.getState().setHovered('__clan__')
      }}
      onPointerOut={() => useShrineStore.getState().setHovered(null)}
    >
      <group ref={ref} position-y={4.12}>
        <VotiveTower compact={compact} hovered={hovered} />
      </group>
      <CourtSeal still={reducedMotion} hovered={hovered} />

      {hovered && (
        <Html center position-y={8.3} className="pointer-events-none select-none">
          <div className="border border-amber-500/60 bg-stone-950/80 px-3 py-1.5 text-center whitespace-nowrap backdrop-blur-sm">
            <p className="text-[10px] tracking-[0.35em] text-amber-200/70 uppercase">A fortaleza</p>
            <p className="font-display text-sm text-stone-100">A Biblioteca do Fim</p>
          </div>
        </Html>
      )}
    </group>
  )
}

/** A Sem-Nome: espada denteada da Chosen, cravada na areia fora do círculo.
 *  Quase apagada à distância — só "acorda" quando alguém a encontra. */
function ChosenBlade() {
  const select = useShrineStore((s) => s.select)
  const setHovered = useShrineStore((s) => s.setHovered)
  const hovered = useShrineStore((s) => s.hoveredSibling === CHOSEN_SEED.id)
  const selected = useShrineStore((s) => s.selectedSibling === CHOSEN_SEED.id)
  // depois da tempestade a lâmina não volta a dormir
  const sworn = useShrineStore((s) => s.stormPhase === 'done')
  const awakened = useExpedition((s) => discoveryCount(s.answers) >= 9) || sworn
  useCursor(hovered)
  const { model, glowMaterials, animations } = useWeaponModel(CHOSEN_SEED.id)
  useIdleAnimation(model, animations)
  const storyStudy = useExpedition((s) => s.studying && s.active === 'chosen')
  const spinRef = useInspectSpin(selected, storyStudy)

  useFrame((_, delta) => {
    // Encontrada (hover), em inspeção ou desperta: a pressão espiritual acorda
    const lit = hovered || selected
    const target = lit ? 1.6 : awakened ? 0.8 : 0.1
    for (const m of glowMaterials) {
      m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, target, 6, delta)
    }
  })

  return (
    <group
      position={CHOSEN_POSITION}
      rotation={[0.1, -0.85, -0.34]}
      onClick={(e) => {
        e.stopPropagation()
        playWeaponDraw(CHOSEN_SEED.order)
        select(CHOSEN_SEED.id)
      }}
      onPointerOver={(e) => {
        e.stopPropagation()
        if (!hovered) playWeaponChime(CHOSEN_SEED.order)
        setHovered(CHOSEN_SEED.id)
      }}
      onPointerOut={() => setHovered(null)}
    >
      {/* pivô do giro no meio da lâmina */}
      <group position-y={1.1} ref={spinRef}>
        <primitive object={model} />
      </group>

      {hovered && (
        <Html center position-y={3.4} className="pointer-events-none select-none">
          {/* recompensa da tempestade: desperta, a lâmina finalmente se apresenta */}
          {awakened ? (
            <div className="border border-amber-200/60 bg-stone-950/80 px-3 py-1.5 text-center whitespace-nowrap backdrop-blur-sm">
              <p className="text-[10px] tracking-[0.35em] text-amber-200/70 uppercase">
                a décima lâmina
              </p>
              <p className="font-display text-sm text-stone-50">A Sem-Nome</p>
            </div>
          ) : (
            <div className="border border-stone-400/60 bg-stone-950/80 px-3 py-1.5 text-center whitespace-nowrap backdrop-blur-sm">
              <p className="text-[10px] tracking-[0.35em] text-stone-400 uppercase">
                sem registro na biblioteca
              </p>
              <p className="font-display text-sm text-stone-100">???</p>
            </div>
          )}
        </Html>
      )}
    </group>
  )
}

/** A Sem-Nome acende um feixe de bordas suaves ao fim da vigília. */
function AwakenedBeacon() {
  const sworn = useShrineStore((s) => s.stormPhase === 'done')
  const awakened = useExpedition((s) => discoveryCount(s.answers) >= 9) || sworn
  const still = useExperienceSettings((s) => s.reducedMotion)
  const lightRef = useRef<THREE.PointLight>(null)
  const beam = useRef<THREE.Mesh>(null)
  const uniforms = useMemo(() => ({ strength: { value: 0 }, phase: { value: 0 } }), [])

  useFrame(({ clock }, delta) => {
    const t = still ? 0 : clock.elapsedTime
    uniforms.phase.value = t
    const target = awakened ? 1 : 0
    const gain = still ? target : THREE.MathUtils.damp(uniforms.strength.value, target, 1.1, delta)
    uniforms.strength.value = gain
    if (beam.current) beam.current.visible = gain > .001
    if (lightRef.current) lightRef.current.intensity = gain * (3 + .22 * Math.sin(t * 1.3))
  })

  return (
    <group position={CHOSEN_POSITION}>
      <mesh ref={beam} position-y={7} raycast={() => null}>
        <cylinderGeometry args={[.72, 1.25, 14, 24, 1, true]} />
        <shaderMaterial
          uniforms={uniforms} toneMapped={false} transparent
          blending={THREE.AdditiveBlending} depthWrite={false}
          vertexShader={`
            varying vec3 towardCamera, radial;
            varying float height;
            void main() {
              vec4 p = modelViewMatrix * vec4(position, 1.);
              towardCamera = -p.xyz;
              radial = normalMatrix * vec3(normal.x, 0., normal.z);
              height = uv.y;
              gl_Position = projectionMatrix * p;
            }`}
          fragmentShader={`
            uniform float strength, phase;
            varying vec3 towardCamera, radial;
            varying float height;
            void main() {
              float d = max(0., dot(normalize(radial), normalize(towardCamera)));
              float taper = smoothstep(0., .10, height) * (1. - smoothstep(.42, 1., height));
              float glow = .18 * pow(d, 3.) + .37 * pow(d, 26.);
              float ripple = .95 + .08 * sin(height * 8. - 1.3 * phase);
              gl_FragColor = vec4(1.2, 1.05, .84, glow * taper * ripple * strength);
              #include <colorspace_fragment>
            }`}
        />
      </mesh>
      <pointLight ref={lightRef} position-y={2.4} color="#e8e2d4" intensity={0} distance={10} decay={2} />
    </group>
  )
}

export function Shrine() {
  return (
    <group>
      <group onClick={(e) => { if (e.delta < 4) useShrineStore.getState().clearSelection() }}>
        <ShrineCourt />
        {[-1, 1].flatMap((x) => [-1, 1].map((z) => <WindBanner key={`${x}-${z}`} position={[x * 10.5, .45, z * 8]} phase={x + z * .6} />))}
      </group>

      <CentralMonolith />
      <ArtifactPedestals />
      <PedestalLights />

      {ARTIFACT_SEEDS.map((seed) => (
        <Artifact key={seed.id} seed={seed} position={pedestalPosition(seed.order)} />
      ))}

      <ChosenBlade />
      <AwakenedBeacon />

      {/* Cinzas da Chosen montadas fora do ChosenBlade: o grupo dela é rotacionado
          e a queda das cinzas precisa continuar vertical */}
      <group position={CHOSEN_POSITION}>
        <group position-y={1.1}>
          <ArtifactAura id={CHOSEN_SEED.id} color={CHOSEN_SEED.color} />
        </group>
      </group>
    </group>
  )
}
