import { MapTable } from './liaEpilogue/MapTable'
import { PostShelter } from './liaEpilogue/PostShelter'
import { PostTerrain } from './liaEpilogue/PostTerrain'
import { RestStation } from './liaEpilogue/RestStation'
import { WatchTrail } from './liaEpilogue/WatchTrail'
import type { Decisions, Pick, Verdict, Visit } from './liaEpilogue/postGeometry'

interface LiaSceneProps {
  stage: Visit
  choice: Pick | undefined
  verdict: Verdict
  reducedMotion: boolean
  decisions?: Decisions
}

/** All three chapters share a post. Moving the camera preserves earlier actions. */
export function LiaEpilogueScene({ stage, choice, verdict, reducedMotion, decisions }: LiaSceneProps) {
  const watch = stage === 'watch' ? choice : decisions?.watch
  const rest = stage === 'rest' ? choice : decisions?.rest
  const map = stage === 'map' ? choice : decisions?.map
  return <>
    <color attach="background" args={['#424856']} />
    <fog attach="fog" args={['#857b71', 19, 84]} />
    <ambientLight color="#cbc2a9" intensity={.69} />
    <hemisphereLight args={['#bac6cb', '#746756', 1.57]} />
    <directionalLight position={[-7.8, 11, -9.6]} intensity={1.8} color="#ffd49c" castShadow
      shadow-mapSize-width={1024} shadow-mapSize-height={1024}
      shadow-camera-left={-13} shadow-camera-right={13} shadow-camera-bottom={-13} shadow-camera-top={12}
      shadow-camera-far={39} shadow-normalBias={.033} shadow-bias={-.0001} />
    <pointLight color="#ffce8a" position={[.4, 2.6, 4.01]} intensity={14} distance={7.9} />
    <pointLight color="#c0e5cf" position={[4.04, 2.62, -.11]} intensity={11} distance={6.1} />
    <group name="Posto de Lia">
      <PostTerrain reducedMotion={reducedMotion} />
      <PostShelter verdict={verdict} reducedMotion={reducedMotion} />
      <WatchTrail choice={watch} sendRoute={map === 1} reducedMotion={reducedMotion} />
      <RestStation choice={rest} reducedMotion={reducedMotion} />
      <MapTable choice={map} verdict={verdict} reducedMotion={reducedMotion} />
    </group>
  </>
}
