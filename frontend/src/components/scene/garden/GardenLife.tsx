import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Group, InstancedMesh, Object3D } from 'three'
import { gustStrength, stormIntensity } from '../../../lib/storm'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { SceneryInstances, type SceneryPiece } from '../SceneryInstances'
import { useWalkTiles } from '../walkBatches'
import { growGarden } from './grove'

function bridgePieces() {
  const pieces: SceneryPiece[] = []
  const height = (z: number) => .37 + .78*(1-(z/3.7)**2)
  for (let j=-9; j<=9; j++) {
    const z = j * .398
    const pitch = Math.atan(.114*z)
    const length = .4/Math.cos(pitch)
    pieces.push({position:[1.8,height(z),z],rotation:[pitch,0,0],scale:[1.47,.114,length-.013],color:j%3?'#996751':'#b27e60'})
    for (const x of [1.1,2.5]) {
      for (const y of [-.117,.38,.75]) {
        pieces.push({position:[x,height(z)+y,z],rotation:[pitch,0,0],
          scale:[y<0?.15:.088,y<0?.18:.087,length+.014],color:y<0?'#84312b':'#d04c34'})
      }
      if (j%3===0) {
        pieces.push({position:[x,height(z)+.438,z],scale:[.12,.94,.12],color:'#be432e'})
        pieces.push({position:[x,height(z)+.896,z],scale:[.156,.081,.156],color:'#e7ba65'})
        pieces.push({position:[x,height(z)+.966,z],scale:[.126,.084,.126],rotation:[0,.75,0],color:'#354841'})
      }
      if (Math.abs(j)===6) pieces.push({position:[x,.39,z],scale:[.21,1,.21],color:'#533e35'})
    }
  }
  return pieces
}

const bridge = bridgePieces()

function FallingPetals() {
  const flowers = useRef<InstancedMesh>(null)
  const item = useMemo(() => new Object3D(), [])
  useFrame(({clock})=>{
    if (!flowers.current) return
    const t = clock.elapsedTime
    const bend = .36*gustStrength(t)+.67*stormIntensity.value
    for (let i=0; i<flowers.current.count; i++) {
      const a = 2.4*i, f=(t*(.095+.003*(i%7)) + i*.61)%1
      const s = (.039 + .012*(i%3)) * Math.min(1,(1-f)*8,f*9)
      item.position.set(-3+2.4*Math.sin(a)+f*(1.86+bend)+Math.cos(a+t)*.34, .233+4.5*(1-f),-1.68+2.06*Math.cos(a)+f*1.55)
      item.rotation.set(t*1.9+a,a+t,.6*Math.cos(t+a))
      item.scale.set(s*.68,s,s)
      item.updateMatrix()
      flowers.current.setMatrixAt(i,item.matrix)
    }
    flowers.current.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={flowers} frustumCulled={false} args={[undefined,undefined,31]} raycast={()=>null}>
    <circleGeometry args={[1,5]}/><meshBasicMaterial color="#ffc5b8" side={DoubleSide} toneMapped={false}/>
  </instancedMesh>
}

export function GardenLife({ compact }: { compact: boolean }) {
  const tree = useMemo(()=>growGarden(compact),[compact])
  useEffect(()=>()=>{tree.grove.dispose(); tree.crown.dispose(); tree.pond.dispose()},[tree])
  const trunk = useWalkTiles(tree.grove, 48)
  const canopy = useWalkTiles(tree.crown, 48)
  const sway = useRef<Group>(null)
  const still = useExperienceSettings(s=>s.reducedMotion)
  useFrame(({clock})=>{
    if (!sway.current) return
    const t = clock.elapsedTime
    sway.current.position.x = still ? 0 : (.027+.051*gustStrength(t)+.083*stormIntensity.value)*Math.sin(t*1.3)
    sway.current.rotation.z = still ? 0 : .007*Math.cos(.87*t)
  })
  return <>
    <mesh ref={trunk} geometry={tree.grove} castShadow receiveShadow>
      <meshLambertMaterial vertexColors side={DoubleSide} />
    </mesh>
    <group ref={sway}>
      <mesh ref={canopy} geometry={tree.crown} castShadow>
        <meshLambertMaterial vertexColors side={DoubleSide} emissive="#6e2039" emissiveIntensity={.26} />
      </mesh>
    </group>
    <mesh geometry={tree.pond}>
      <meshLambertMaterial vertexColors side={DoubleSide} />
    </mesh>
    <SceneryInstances pieces={bridge} castShadow receiveShadow>
      <boxGeometry /><meshStandardMaterial roughness={.72} />
    </SceneryInstances>
    {!compact && !still && <FallingPetals/>}
  </>
}
