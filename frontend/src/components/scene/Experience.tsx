import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { OrbitControls } from '@react-three/drei'
import type { EffectComposer as Composer } from 'postprocessing'
import { useThree } from '@react-three/fiber'
import { CameraRig } from './CameraRig'
import { WalkBatches, useWalkBatches } from './walkBatches'
import { DesertEnvironment, DesertReflections } from './DesertEnvironment'
import { Footprints } from './Footprints'
import { TrailRemains } from './TrailRemains'
import { DesertAftermath } from './DesertAftermath'
import { DustParticles } from './DustParticles'
import { Landmarks } from './Landmarks'
import { EchoRelics } from './EchoRelics'
import { Observatory } from './Observatory'
import { RaptorBirds } from './RaptorBirds'
import { SandBursts } from './SandBursts'
import { SandStorm } from './SandStorm'
import { Shrine } from './Shrine'
import { FOG_FAR, FOG_NEAR } from '../../lib/storm'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useShrineStore } from '../../store/useShrineStore'
import { useObservatory } from '../../store/useObservatory'
import { useExpedition } from '../../store/useExpedition'
import { INVESTIGATIONS, isInvestigation, type ChapterSite } from '../../data/investigations'
import { useInvestigations } from '../../store/useInvestigations'
import { useTrail } from '../../store/useTrail'
import { TrailWalkingScene } from './TrailWalkingScene'
import { playExpeditionCue } from '../../lib/expeditionAudio'
import { liaStage, useLiaEpilogue } from '../../store/useLiaEpilogue'
import { useScenery } from '../../store/useScenery'
import { SceneryCapture } from './SceneryCapture'
import { useFreeWalk } from '../../store/useFreeWalk'
import { GardenPath } from './GardenPath'
import { FreeWalkScene } from './FreeWalkScene'
import { useFortress } from '../../store/useFortress'
import { FORTRESS_ROOMS } from '../../data/fortress'
import { createStoneTexture, StoneTextureContext } from '../../lib/useStoneTexture'

const Residents = lazy(() => import('./residents/Residents').then(module => ({ default: module.Residents })))
const InvestigationRooms = lazy(() => import('./investigation/InvestigationRooms').then((module) => ({ default: module.InvestigationRooms })))
const CartographerChamber = lazy(() => import('./CartographerChamber').then((module) => ({ default: module.CartographerChamber })))
const LiaEpilogueScene = lazy(() => import('./LiaEpilogueScene').then((module) => ({ default: module.LiaEpilogueScene })))
const CinemaEffects = lazy(() => import('./CinemaEffects').then((module) => ({ default: module.CinemaEffects })))
const FortressInterior = lazy(() => import('./fortress/FortressInterior').then((module) => ({ default: module.FortressInterior })))

function BranchLoading({ setLoading }: { setLoading: (loading: boolean) => void }) {
  useLayoutEffect(() => {
    setLoading(true)
    return () => setLoading(false)
  }, [setLoading])
  return null
}

function FieldWorld({ site, reducedMotion }: { site: ChapterSite; reducedMotion: boolean }) {
  const solved = useInvestigations((state) => isInvestigation(site) && state.solved.includes(site))
  const values = useInvestigations((state) => isInvestigation(site) ? state.values[site] : undefined)
  const verdict = useInvestigations((state) => state.verdict)
  const assembly = useInvestigations((state) => state.assembly)

  return site === 'chamber'
    ? <CartographerChamber verdict={verdict} reducedMotion={reducedMotion} assembly={assembly}
        onPlace={(part) => {
          if (useInvestigations.getState().place(part)) playExpeditionCue('turn', assembly.length)
        }} />
    : <InvestigationRooms id={site} values={values ?? INVESTIGATIONS[site].initial} solved={solved} reducedMotion={reducedMotion}
        onControl={(index) => {
          if (solved) return
          useInvestigations.getState().turn(index)
          playExpeditionCue('turn', index)
        }} />
}

function DesertWorld({ reducedMotion, cinematic }: { reducedMotion: boolean; cinematic: boolean }) {
  const throughLens = useObservatory((s) => s.viewing !== null)
  return <>
    <fog attach="fog" args={['#c97f52', FOG_NEAR, FOG_FAR]} />
    <DesertEnvironment />
    <group visible={!throughLens}>
      <Landmarks />
      <DesertAftermath reducedMotion={reducedMotion} />
      <TrailRemains />
      <EchoRelics />
      <Observatory />
      {!reducedMotion && <DustParticles key={cinematic ? 'cinematic' : 'balanced'} count={cinematic ? 260 : 90} />}
      {/* DesertEnvironment writes fog before SandStorm layers the sand density. */}
      <SandStorm />
      <SandBursts />
      <Shrine />
      {!reducedMotion && <RaptorBirds />}
    </group>
  </>
}

function StageInputs() {
  const weaponStudy = useExpedition((s) => !s.free && s.studying)
  const panorama = useScenery((s) => s.active)
  const freeWalk = useFreeWalk((s) => s.active)
  const setEvents = useThree((s) => s.setEvents)
  useEffect(() => {
    setEvents({ enabled: !weaponStudy && !panorama && !freeWalk })
    return () => setEvents({ enabled: true })
  }, [setEvents, weaponStudy, panorama, freeWalk])
  return null
}

function LiaWorld({ reducedMotion }: { reducedMotion: boolean }) {
  const verdict = useInvestigations((s) => s.verdict)
  const stageIndex = useLiaEpilogue((s) => s.stageIndex)
  const choices = useLiaEpilogue((s) => s.choices)
  if (!verdict) return null
  return <LiaEpilogueScene
    stage={liaStage(stageIndex)}
    choice={choices[stageIndex]}
    decisions={{ watch: choices[0], rest: choices[1], map: choices[2] }}
    verdict={verdict} reducedMotion={reducedMotion}
  />
}

export function Experience({ onBranchLoading }: { onBranchLoading: (loading: boolean) => void }) {
  const composer = useRef<Composer>(null)
  const stone = useMemo(() => createStoneTexture(), [])
  useEffect(() => () => stone.dispose(), [stone])
  const cinematic = useExperienceSettings((s) => s.quality === 'cinematic')
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const autoTour = useExperienceSettings((s) => s.autoTour)
  const overview = useShrineStore((s) => s.currentView === 'overview' && !s.isAnimating)
  const free = useExpedition((s) => s.free)
  const started = useExpedition((s) => s.started)
  const field = useInvestigations((s) => s.active)
  const leg = useTrail((s) => s.leg)
  const lia = useLiaEpilogue((s) => s.active)
  const freeWalk = useFreeWalk((s) => s.active)
  const fortressRoom = useFortress((s) => s.room)
  const fortressOpened = useFortress((s) => s.opened)
  const activateFortress = useFortress((s) => s.activate)
  const postcard = lia && !free && started
  const interior = started && !free && field
  const batches = useWalkBatches(!cinematic && (freeWalk || !!leg) && !fortressRoom && !postcard && !interior)
  const loading = <BranchLoading setLoading={onBranchLoading} />

  return (
    <>
      <CameraRig />
      <StageInputs />
      <SceneryCapture composer={composer} />
      <DesertReflections enabled={!postcard && !interior && !fortressRoom} />
      {fortressRoom ? <Suspense fallback={loading}>
        <FortressInterior room={fortressRoom} activated={fortressOpened > FORTRESS_ROOMS.indexOf(fortressRoom)}
          onActivate={activateFortress} compact={!cinematic} reducedMotion={reducedMotion} />
      </Suspense>
        : postcard ? <Suspense fallback={loading}><LiaWorld reducedMotion={reducedMotion} /></Suspense>
        : interior ? <Suspense fallback={loading}><FieldWorld key={interior} site={interior} reducedMotion={reducedMotion} /></Suspense>
        : <StoneTextureContext.Provider value={stone}>
          <GardenPath showDish={leg?.to !== 'oasis' || leg.from !== 'gate' || free} walking={Boolean(freeWalk || leg)} reduced={reducedMotion} cinematic={cinematic} />
          {(freeWalk || leg) && <Suspense fallback={null}><Residents /></Suspense>}
          <WalkBatches.Provider value={batches}>
            <DesertWorld reducedMotion={reducedMotion} cinematic={cinematic} />
          </WalkBatches.Provider>
        </StoneTextureContext.Provider>}
      {leg && started && !free && !interior && !postcard && <TrailWalkingScene key={leg.from + ':' + leg.to} leg={leg} />}
      {freeWalk && free && <FreeWalkScene />}
      {(freeWalk || leg) && <Footprints key={freeWalk ? 'free' : leg?.to} />}

      <OrbitControls
        makeDefault
        autoRotate={free && !freeWalk && !fortressRoom && autoTour && overview && !reducedMotion}
        autoRotateSpeed={0.45}
        onStart={() => useExperienceSettings.getState().setAutoTour(false)}
        enableDamping={!reducedMotion}
        dampingFactor={0.07}
        rotateSpeed={0.65}
        zoomSpeed={0.8}
        target={[0, 2.5, 0]}
        minDistance={6}
        maxDistance={100}
        maxPolarAngle={Math.PI / 2 - 0.06}
        enablePan={false}
      />

      {cinematic && <Suspense fallback={null}>
        <CinemaEffects composer={composer} reducedMotion={reducedMotion} />
      </Suspense>}
    </>
  )
}
