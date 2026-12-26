import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CircleGeometry, CylinderGeometry, DodecahedronGeometry, DoubleSide, LatheGeometry, Vector2, type Group, type Mesh } from 'three'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import { usePathChoices } from '../../../store/usePathChoices'
import { Parts } from '../paintedParts'

const tau = Math.PI * 2

function carveStone() {
  const p = new Parts()
  function band(bottom: number, top: number, low: number, high: number, tint: string) {
    p.add(new CylinderGeometry(top,bottom,high-low,10),tint,[0,(low+high)/2,0])
  }
  band(.67,.61,-.11,.084,'#625247')
  band(.61,.54,.084,.16,'#93806a')
  band(.54,.498,.16,.342,'#756356')
  band(.54,.535,.227,.251,'#bd915c')
  band(.50,.566,.342,.396,'#4e4841')
  band(.566,.517,.396,.463,'#958676')
  for (let i=0; i<10; i++) {
    const a = (i+.5)*tau/10
    p.block('#d3ab70',[Math.sin(a)*.502,.24,Math.cos(a)*.502],[.069,.069,.026],[0,a,.785])
    if (i%3===0) p.add(new DodecahedronGeometry(.144,0).scale(1,.72,1.29),
      i%2 ? '#998365' : '#837160',[.63*Math.cos(a),.036,.63*Math.sin(a)],[0,a,.5])
  }
  return p.merge()
}

export function PathStone({ small = false }: { small?: boolean }) {
  const stone = useMemo(()=>carveStone(),[])
  useEffect(()=>()=>stone.dispose(),[stone])
  return <mesh geometry={stone} scale={small ? [.93,.87,.93] : 1} castShadow receiveShadow>
    <meshStandardMaterial vertexColors roughness={.91}/>
  </mesh>
}

// The underglaze and the two gilt rims follow the vessel profile, even upside down.
function dish(small: boolean) {
  const p = new Parts()
  const rim = small ? '#26768a' : '#255864'
  const clay = small ? '#fff1cd' : '#cae5da'
  function glaze(tint: string, ...profile: number[][]) {
    p.add(new LatheGeometry(profile.map(([r,y])=>new Vector2(r,y)),32),tint)
  }
  glaze(clay,[0,.009],[.11,.009],[.122,.0],[.14,0],[.139,.023],[.224,.047])
  glaze(rim,[.224,.047],[.247,.066],[.261,.089])
  glaze('#e7af55',[.261,.089],[.256,.098],[.246,.097])
  glaze(clay,[.246,.097],[.227,.079])
  glaze(rim,[.227,.079],[.215,.073])
  glaze(clay,[.215,.073],[.18,.05],[.079,.032],[0,.032])
  glaze('#c29249',[.126,.002],[.14,-.002],[.141,.008])
  for (let j=0; j<8; j++) {
    const a = tau*j/8
    const x = Math.sin(a), z = Math.cos(a)
    p.ball(rim,[x*.049,.032,z*.049],[.013,.003,.031],[0,a,0])
    p.ball('#f9d69d',[x*.25,.074,z*.25],[.017,.007,.009],[0,a,0])
  }
  return p.merge()
}

function basin(sand: boolean) {
  const p = new Parts()
  p.add(new DodecahedronGeometry(1,0).scale(.62,.24,.48),'#797e6a',[0,.04,0])
  p.add(new DodecahedronGeometry(1,0).scale(.237,.068,.214),'#777c67',[-.26,.193,.06])
  p.add(new DodecahedronGeometry(1,0).scale(.259,.091,.225),'#949479',[.255,.218,-.12])
  if (sand) {
    p.add(new CircleGeometry(.25,24).scale(1,.7,1),'#deb87b',[.105,.263,.15],[-Math.PI/2,0,0])
    for (let j=0; j<4; j++) {
      const x = -.011+j*.069, z = .136+(j%2)*.053
      for (const a of [-.5,0,.5]) p.limb('#745337',[x,.266,z],[x+.055*Math.cos(a),.266,z+.056*Math.sin(a)],.006,.002)
      p.limb('#745337',[x,.266,z],[x-.014,.266,z],.005,.002)
    }
  }
  return p.merge()
}

// The feet are the pivot. The bill dips into the water while the toes stay on the lip.
function kingfisher(chick: boolean) {
  const p = new Parts()
  const ink = '#152c38', blue = chick ? '#99603a' : '#256b79', light = chick ? '#daa259' : '#52baba'
  p.ball('#d57b36',[0,.105,0],[.134,.091,.078],[0,0,-.12])
  p.ball('#fff2cf',[-.057,.109,0],[.086,.077,.071])
  p.ball(blue,[-.096,.184,0],[.084,.074,.076])
  p.ball('#ffedce',[-.128,.157,0],[.063,.041,.065])
  p.limb('#6b3931',[-.162,.173,0],[-.251,.137,0],.023,.002)
  p.limb('#f2992f',[-.168,.161,0],[-.25,.136,0],.016,.001)
  for (const s of [-1,1]) {
    p.sweep(ink,[-.161,.19,s*.044],[-.103,.187,s*.093],[-.028,.167,s*.043],.021,.013)
    p.sweep(light,[-.142,.222,s*.047],[-.055,.277,s*.052],[-.011,.23,s*.021],.012,.013)
    p.ball('#ba7e38',[-.121,.193,s*.071],[.021,.022,.012])
    p.ball('#101a22',[-.124,.194,s*.075],[.018,.018,.013])
    p.ball('#fffbea',[-.131,.201,s*.085],[.005,.005,.003])
    p.sweep(ink,[.068,.133,s*.022],[.157,.126,s*.024],[.221,.168,s*.031],.017,.022)
    p.ball(blue,[.037,.124,s*.053],[.105,.059,.033],[0,0,-.19])
    for (let j=0; j<3; j++) {
      const y = .11+j*.018
      p.sweep(j===1 ? blue : light,[.005,y+.005,s*.081],[.062,y,s*.091],[.14-j*.012,y-.036,s*.046],.009,.006)
    }
    p.limb('#ae5d2c',[-.018,.064,s*.03],[.0,.003,s*.03],.011,.007)
    p.limb('#ec983a',[.0,.006,s*.03],[-.031,.005,s*.029],.008,.003)
  }
  return p.merge().translate(0,.007,0)
}

function DrinkingBirds({ family }: { family: boolean }) {
  const still = useExperienceSettings(s=>s.reducedMotion)
  const mother = useRef<Group>(null)
  const chicks = useRef<Group>(null)
  const ripple = useRef<Mesh>(null)
  const adult = useMemo(()=>kingfisher(false),[])
  const chick = useMemo(()=>kingfisher(true),[])
  useEffect(()=>()=>{ adult.dispose(); chick.dispose() },[adult,chick])
  useFrame(({clock})=>{
    if (!mother.current) return
    const t = still ? 0 : clock.elapsedTime
    const phase = t * 1.86
    const dip = Math.max(0, Math.sin(phase))**4
    mother.current.rotation.z = -.045+.692*dip
    if (ripple.current) {
      const age = (phase + tau*.75)%tau
      ripple.current.visible = age < 1.96
      ripple.current.scale.setScalar(.018+.03*age)
    }
    chicks.current?.children.forEach((bird,i)=>{
      bird.position.y = still ? 0 : .034*Math.max(0,Math.cos(4*t+i*2.4))**5
      bird.rotation.z = still ? -.15 : -.14+.19*Math.sin(3.3*t+i*1.7)
    })
  })
  return <group position={[.26,.344,-.12]}>
    <mesh rotation-x={-Math.PI/2}>
      <circleGeometry args={[.158,32]}/>
      <meshStandardMaterial color="#77cddd" emissive="#205956" emissiveIntensity={.5} roughness={.15} />
    </mesh>
    <mesh ref={ripple} position={[-.036,.002,-.018]} rotation-x={-Math.PI/2}>
      <ringGeometry args={[.93,1,24]}/><meshBasicMaterial color="#c6f1ed" transparent opacity={.57} depthWrite={false}/>
    </mesh>
    <group ref={mother} position={[.185,.019,-.018]} scale={.8}>
      <mesh geometry={adult} castShadow><meshStandardMaterial vertexColors roughness={.78}/></mesh>
    </group>
    {family && <group ref={chicks} position={[-.474,.003,.216]}>
      {[-1,1].map(side=><group key={side} position={[side*.078,0,side*.055]} rotation-y={Math.PI+side*.27} scale={.51}>
        <mesh geometry={chick} castShadow><meshStandardMaterial vertexColors roughness={.86}/></mesh>
      </group>)}
    </group>}
  </group>
}

export function RainDishes() {
  const choice = usePathChoices(s=>s.choices.saucer)
  const family = usePathChoices(s=>s.family)
  const sand = choice === 1
  const stand = useMemo(()=>basin(sand),[sand])
  const large = useMemo(()=>dish(false),[])
  const small = useMemo(()=>dish(true),[])
  useEffect(()=>()=>stand.dispose(),[stand])
  useEffect(()=>()=>{large.dispose(); small.dispose()},[large,small])
  return <>
    <mesh geometry={stand} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.97} flatShading /></mesh>
    <mesh geometry={large} position={[-.27,.251,.06]} rotation-z={.05} castShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.32} />
    </mesh>
    <mesh geometry={small} position={[.26,choice===0 ? .29 : .318,-.12]} rotation-z={choice===0 ? 0 : Math.PI-.08} scale={.76} castShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.32} />
    </mesh>
    {choice === 0 && <DrinkingBirds family={family}/>}
  </>
}
