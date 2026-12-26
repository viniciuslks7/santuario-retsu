import { Suspense, useCallback, useEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'
import { Experience } from './Experience'
import { useShrineStore } from '../../store/useShrineStore'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useObservatory } from '../../store/useObservatory'
import { useExpedition } from '../../store/useExpedition'
import { useTrail } from '../../store/useTrail'
import { freeWalkPose, useFreeWalk } from '../../store/useFreeWalk'
import { useWaypoint } from '../../store/useWaypoint'
import { useInvestigations } from '../../store/useInvestigations'
import { SceneFallback, SceneLoading, type ReadingActions } from '../ui/SceneFallback'

const sceneCamera = { position: [0, 11, 28] as [number, number, number], fov: 45, near: .1, far: 600 }
const cinematicDpr: [number, number] = [1, 1.5]

function SceneReady({ onReady }: { onReady: () => void }) {
  useEffect(() => {
    onReady()
    useObservatory.getState().setSceneReady(true)
    return () => useObservatory.getState().setSceneReady(false)
  }, [onReady])
  return null
}

function BalancedRefresh({ enabled, still }: { enabled: boolean; still: boolean }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    if (!enabled) return
    invalidate()
    // With motion reduced, a stationary walk has no ambient animation. Keep
    // input sampling at 30 Hz (dragging edits the pose outside React) without
    // submitting an identical frame over and over to the GPU.
    let free = useFreeWalk.getState(), trail = useTrail.getState(), mark = useWaypoint.getState()
    let { yaw, pitch } = freeWalkPose
    let settle = 6
    function refreshWalk() {
      const next = useFreeWalk.getState(), leg = useTrail.getState(), waypoint = useWaypoint.getState()
      const moving = (next.active && (next.forward || next.side || next.turn || next.cruising))
        || (leg.leg && (leg.direction || leg.look))
      if (moving || free !== next || trail !== leg || mark !== waypoint
        || yaw !== freeWalkPose.yaw || pitch !== freeWalkPose.pitch) {
        free = next
        trail = leg
        mark = waypoint
        yaw = freeWalkPose.yaw
        pitch = freeWalkPose.pitch
        settle = 6
      }
      if (settle > 0) {
        settle--
        invalidate()
      }
    }
    const timer = window.setInterval(still ? refreshWalk : invalidate, 1000 / 30)
    return () => window.clearInterval(timer)
  }, [enabled, still, invalidate])
  return null
}

function LoadingScene(actions: ReadingActions) {
  const progress = useProgress((s) => s.progress)
  return <SceneLoading {...actions} progress={progress} />
}


export default function SceneStage({ onJournal, onAtlas, reading }: ReadingActions & { reading: boolean }) {
  const quality = useExperienceSettings((s) => s.quality)
  const reducedMotion = useExperienceSettings((s) => s.reducedMotion)
  const movingAlongTrail = useTrail((s) => s.leg !== null)
  const freeWalking = useFreeWalk((s) => s.active)
  const [ready, setReady] = useState(false)
  const [branchLoading, setBranchLoading] = useState(false)
  const [contextLost, setContextLost] = useState(false)
  const [visible, setVisible] = useState(!document.hidden)
  const suspended = !visible || (ready && reading)
  const animate = !reducedMotion || movingAlongTrail || freeWalking
  const balanced = quality === 'balanced'
  const onReady = useCallback(() => setReady(true), [])
  useEffect(() => {
    const update = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [])
  if (contextLost) return <SceneFallback onJournal={onJournal} onAtlas={onAtlas} />
  return <>
    <Canvas
      shadows={!balanced} frameloop={suspended ? 'never' : animate && !balanced ? 'always' : 'demand'}
      camera={sceneCamera}
      dpr={quality === 'cinematic' ? cinematicDpr : 1}
      fallback={<SceneFallback onJournal={onJournal} onAtlas={onAtlas} />}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (event) => {
          event.preventDefault()
          useShrineStore.getState().setAnimating(false)
          useFreeWalk.getState().close('interrupted')
          useTrail.getState().cancel('interrupted')
          setContextLost(true)
        }, { once: true })
      }}
      onPointerMissed={() => {
        if (useExpedition.getState().free && !useInvestigations.getState().active && !useObservatory.getState().viewing) {
          useShrineStore.getState().clearSelection()
        }
      }}>
      <Suspense fallback={null}>
        <Experience onBranchLoading={setBranchLoading} />
        <BalancedRefresh enabled={!suspended && animate && balanced} still={reducedMotion} />
        <SceneReady onReady={onReady} />
      </Suspense>
    </Canvas>
    {!ready && <LoadingScene onJournal={onJournal} onAtlas={onAtlas} />}
    {ready && branchLoading && <SceneFallback onJournal={onJournal} onAtlas={onAtlas} />}
  </>
}
