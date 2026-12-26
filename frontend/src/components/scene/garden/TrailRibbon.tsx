import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, useEffect } from 'react'
import { DoubleSide, type Mesh } from 'three'
import { gustStrength, stormIntensity } from '../../../lib/storm'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { Parts } from '../paintedParts'

function weave(color: string) {
  const cloth = new Parts()
  const stripe = (tint: string, start: number, end: number, rows: number) => {
    cloth.surface(tint,12,rows,false,(u,v) => {
      const height = start+(end-start)*v
      const notch = .105*(1-Math.abs(height))*u**6
      return [.54*u-notch,.093*height-.047*u*u+.02*Math.sin(u*6),.051*Math.sin(8*u+.5*height)*u]
    }, (u)=>.89+.19*Math.sin(8*u))
  }
  stripe('#ecc884',-1,-.82,1)
  stripe(color,-.82,.82,4)
  stripe('#ecc884',.82,1,1)
  cloth.ball('#bd8547',[0,0,0],[.049,.1,.044])
  return cloth.merge()
}

export function TrailRibbon({ tint, reduced }: { tint: string; reduced?: boolean }) {
  const cloth = useMemo(()=>weave(tint),[tint])
  useEffect(()=>()=>cloth.dispose(),[cloth])
  const still = useExperienceSettings(s=>s.reducedMotion)
  const ribbon = useRef<Mesh>(null)
  useFrame(({clock})=>{
    if (!ribbon.current) return
    const t = clock.elapsedTime
    const gust = (reduced ?? still) ? 0 : .13+gustStrength(t)*.16+stormIntensity.value*.38
    ribbon.current.rotation.x = gust*Math.sin(t*2.4)
    ribbon.current.rotation.y = gust*Math.sin(t*1.7)*.58
  })
  return <mesh ref={ribbon} geometry={cloth}>
    <meshStandardMaterial vertexColors side={DoubleSide} roughness={.89}/>
  </mesh>
}
