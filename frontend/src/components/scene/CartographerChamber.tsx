import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { InvestigationId } from '../../data/investigations'
import { CartographerMechanism } from './cartographer/CartographerMechanism'
import { ChamberArchitecture } from './cartographer/ChamberArchitecture'
import { ChamberDust, ChamberSky, ProcessionLight } from './cartographer/ChamberAtmosphere'
import { MapVault } from './cartographer/MapVault'
import { makeMasonryTexture, makeMosaicTexture, makeOriginalMapTexture, makeTimberTexture } from './cartographer/chamberTextures'

type ChamberVerdict = 'share' | 'archive' | null

const untouchedLight = new THREE.Color('#f6ca92')
const litBeacon = new THREE.Color('#ffcc89')
const archiveLight = new THREE.Color('#a5d9d4')
const distantLight = new THREE.Color('#9ac3bc')

function ChamberLights({ verdict, reducedMotion }: { verdict: ChamberVerdict; reducedMotion: boolean }) {
  const key = useRef<THREE.DirectionalLight>(null)
  const vault = useRef<THREE.PointLight>(null)
  const archived = verdict === 'archive'
  const shared = verdict === 'share'

  useFrame((_, delta) => {
    const amount = reducedMotion ? 1 : 1 - Math.exp(-Math.min(delta, .06) * 2.9)
    if (key.current) {
      key.current.color.lerp(archived ? archiveLight : shared ? litBeacon : untouchedLight, amount)
      key.current.intensity = THREE.MathUtils.lerp(key.current.intensity, archived ? 1.23 : 1.56, amount)
    }
    if (vault.current) {
      vault.current.color.lerp(archived ? archiveLight : distantLight, amount)
      vault.current.intensity = THREE.MathUtils.lerp(vault.current.intensity, archived ? 52 : 25, amount)
    }
  })

  return <>
    <hemisphereLight args={['#abc2e0', '#483b35', .58]} />
    <directionalLight position={[-6.2, 10.1, -6.8]} color="#b2c9f3" intensity={1.37} />
    <directionalLight ref={key} position={[4.6, 7.8, 6.8]} color={untouchedLight} intensity={1.56} castShadow
      shadow-mapSize={[1024, 1024]} shadow-camera-left={-11} shadow-camera-right={11}
      shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-far={33}
      shadow-bias={-.00018} shadow-normalBias={.023} />
    <pointLight position={[-5.1, 3.7, 2.6]} color="#ffd098" intensity={39} distance={14} decay={2} />
    <pointLight position={[5.2, 3.4, -3.8]} color="#ffa86e" intensity={26} distance={13} decay={2} />
    <pointLight ref={vault} position={[.78, 3.55, -5.34]} color={distantLight} intensity={25} distance={12} decay={2} />
  </>
}

export function CartographerChamber({ verdict, reducedMotion, assembly, onPlace }: {
  verdict: ChamberVerdict
  reducedMotion: boolean
  assembly?: readonly InvestigationId[]
  onPlace?: (id: InvestigationId) => void
}) {
  const scenery = useMemo(() => ({
    stone: makeMasonryTexture(),
    mosaic: makeMosaicTexture(),
    map: makeOriginalMapTexture(),
    timber: makeTimberTexture(),
  }), [])
  useEffect(() => () => {
    scenery.stone.dispose()
    scenery.mosaic.dispose()
    scenery.map.dispose()
    scenery.timber.dispose()
  }, [scenery])

  return <group name="Câmara da Cartógrafa">
    <ChamberSky />
    <ChamberLights verdict={verdict} reducedMotion={reducedMotion} />
    <ChamberArchitecture stone={scenery.stone} mosaic={scenery.mosaic} />
    <MapVault stone={scenery.stone} timber={scenery.timber} map={scenery.map} opened={verdict === 'archive'} reducedMotion={reducedMotion} />
    <CartographerMechanism stone={scenery.stone} map={scenery.map} verdict={verdict}
      reducedMotion={reducedMotion} assembly={assembly} onPlace={onPlace} />
    <ProcessionLight shared={verdict === 'share'} reducedMotion={reducedMotion} />
    <ChamberDust verdict={verdict} reducedMotion={reducedMotion} />
  </group>
}
