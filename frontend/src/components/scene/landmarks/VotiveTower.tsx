import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, MathUtils, MeshBasicMaterial, TorusGeometry } from 'three'
import { skyLight } from '../../../lib/storm'
import { Parts, type Point } from '../paintedParts'
import { makeRoofSlope } from './pagodaGeometry'

const pine = '#254948'
const gold = '#efba66'
const red = '#a63e27'
const lacquer = '#53292a'
const teal = '#427271'
const tau = Math.PI*2
const sides = [-1,1]

// Temple, shoji and gilt details have their own light response. All four sides
// share three batches, even when the floating model is viewed from below.
function makeTower(compact: boolean) {
  const wood = new Parts(), brass = new Parts(), lights = new Parts()
  function eaves(cx: number, y: number, width: number, h: number) {
    const small = width < 1.5
    const segments = small ? 4 : compact ? 7 : 10
    wood.add(makeRoofSlope(width,h,segments),pine,[cx,y,0])
    const span = width*.67
    // The curved fascia follows the actual lower edge of makeRoofSlope.
    for (let i=0;i<4;i++) {
      const a = i*tau/4
      const point = (u:number, offset:number, extension = 0): Point => {
        const x = (2*u-1)*(span+extension), z=span+extension
        return [cx+x*Math.cos(a)+z*Math.sin(a),y+h*(.18+.14*Math.pow(Math.abs(2*u-1),7))+offset,z*Math.cos(a)-x*Math.sin(a)]
      }
      wood.surface(teal,segments,1,false,(u,v)=>point(u,(v-1)*h*.15), u=>.6+.35*u)
      brass.surface(gold,segments,1,false,(u,v)=>point(u,(v-.45)*h*.055,.006))
      const corner=point(0,0)
      const tip: Point=[cx+1.05*(corner[0]-cx),corner[1]+.13*h,1.05*corner[2]]
      brass.limb(gold,corner,tip,.035*h,.012*h)
      if (!small) {
        lights.ball('#ffd990',[corner[0],corner[1]-.123,corner[2]],[.029,.053,.029])
        brass.limb(gold,corner,[corner[0],corner[1]-.102,corner[2]],.009,.009)
      }
    }
    wood.block(lacquer,[cx,y-.024,0],[width*1.12,.09,width*1.12])
    wood.block(red,[cx,y-.09,0],[width*.95,.085,width*.95])
  }
  for (const [y,w,depth] of [[-2.32,2.04,1.92],[-2.49,1.92,1.64],[-2.7,1.58,.78]]) {
    wood.limb(pine,[0,y-.14,0],[0,y,0],depth,w)
    brass.limb(gold,[0,y-.05,0],[0,y-.017,0],w*.991,w)
  }
  brass.limb(gold,[0,-3.025,0],[0,-2.8,0],.018,.55)
  wood.block(lacquer,[0,-.01,0],[2.14,4.54,1.83])
  for (const s of sides) {
    // Twin side chapels, banded in vermilion.
    wood.block(red,[s*1.49,-1.04,0],[.64,2.5,.86])
    for (const k of sides) {
      wood.block(pine,[s*1.49,-1.06,k*.44],[.5,2.14,.045])
      for (let j=0;j<4;j++) lights.block('#ff9b4a',[s*1.49,-1.79+.48*j,k*.47],[.192,.28,.031])
    }
    for (const y of [-2.17,-1.54,-1.05,-.56]) brass.block(gold,[s*1.49,y,0],[.69,.04,.94])
    eaves(s*1.49,.2,1.03,.61)
  }
  for (let i=0; i<4;i++) {
    const a = i*tau/4
    const depth = i%2 ? 1.08 : .925
    const width = i%2 ? .89 : 1.05
    const pos = (x:number,y:number,z:number): Point =>
      [Math.cos(a)*x+Math.sin(a)*(depth+z),y,-Math.sin(a)*x+Math.cos(a)*(depth+z)]
    for (const s of sides) {
      wood.block(red,pos(width*s,0,.01),[.138,4.59,.138],[0,a,0])
      for (const y of [-2.17,-.14,.88,1.99]) brass.block(gold,pos(width*s,y,.015),[.162,.075,.162],[0,a,0])
    }
    for (const [cy,h] of [[-1.355,1.24],[.037,.84],[1.51,.94]]) {
      const w = width*.76
      wood.block('#182b31',pos(0,cy,.005),[2*w+.16,h+.13,.07],[0,a,0])
      lights.block((cy<0 && i%2===0) ? '#ff9c44' : '#ffe6ab',pos(0,cy,.056),[2*w,h,.02],[0,a,0])
      for (let j=-4;j<=4;j++) {
        wood.block(j%2===0 ? red : lacquer,pos(j*w/4,cy,.096),[j%2 === 0 ? .059 : .027,h+.055,.072],[0,a,0])
      }
      for (const s of sides) {
        wood.block(red,pos(0,cy+s*h*.5,.12),[2*w+.12,.083,.092],[0,a,0])
        wood.block(lacquer,pos(0,cy+s*h*.27,.083),[2*w,.034,.03],[0,a,0])
      }
    }
    // A nine-petal crest in front of each lantern window.
    wood.add(new TorusGeometry(.295,.05,4,24),pine,pos(0,.037,.143),[0,a,0])
    brass.add(new TorusGeometry(.30,.017,4,24),gold,pos(0,.037,.204),[0,a,0])
    for (let j=0;j<9;j++) {
      const t=j*tau/9
      brass.block(gold,pos(.166*Math.sin(t),.037+.166*Math.cos(t),.188),[.051,.185,.052],[0,a,-t])
    }
    for (const y of [-.53,.89]) {
      wood.block(red,pos(0,y,.20),[2*width+.54,.122,.37],[0,a,0])
      brass.block(gold,pos(0,y+.04,.391),[2*width+.56,.035,.023],[0,a,0])
    }
  }
  eaves(0,.73,2.35,.67)
  for(let i=0;i<3;i++) {
    const w = 2.75-i*.5, y=2.19+i*.67
    if (i) wood.block(red,[0,y-.39,0],[w*.64,.67,w*.64])
    eaves(0,y,w,.76)
  }
  brass.limb(gold,[0,4.17,0],[0,4.99,0],.109,.01)
  for (let j=0;j<4;j++) brass.add(new TorusGeometry(.162-j*.029,.031,4,12),gold,[0,4.24+j*.105,0],[Math.PI/2,0,0])
  return { frame:wood.merge(), trim:brass.merge(), light:lights.merge() }
}

export function VotiveTower({ compact, hovered }: { compact: boolean; hovered: boolean }) {
  const tower = useMemo(()=>makeTower(compact),[compact])
  const windows = useRef<MeshBasicMaterial>(null)
  useEffect(()=>()=>{for (const part of Object.values(tower)) part.dispose()},[tower])
  useFrame((_,delta)=>{
    if (!windows.current) return
    const lamp = windows.current.color
    const target = hovered ? 2.85 : .53 + 1.15*skyLight.lamps
    lamp.setScalar(MathUtils.damp(lamp.r,target,6,delta))
  })
  return <>
    <mesh geometry={tower.frame} castShadow receiveShadow>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.74} />
    </mesh>
    <mesh geometry={tower.trim}>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={.47} metalness={.47} emissive="#b56a22" emissiveIntensity={.34} />
    </mesh>
    <mesh geometry={tower.light}><meshBasicMaterial ref={windows} vertexColors toneMapped={false} /></mesh>
  </>
}

export function CourtSeal({ still, hovered }: { still: boolean; hovered: boolean }) {
  const uniforms=useMemo(()=>({ angle:{value:0}, glow:{value:1} }),[])
  useFrame(({clock},delta)=>{
    uniforms.angle.value=still ? 0 : clock.elapsedTime*.055
    uniforms.glow.value=MathUtils.damp(uniforms.glow.value,hovered ? 1.36 : .65+skyLight.lamps*.34,5,delta)
  })
  return <mesh position-y={.676} rotation-x={-Math.PI/2} raycast={()=>null}>
    <ringGeometry args={[.24,2.73,96]} />
    <shaderMaterial uniforms={uniforms} transparent depthWrite={false} toneMapped={false}
      vertexShader={`
        varying vec2 p;
        void main(){
          p=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`}
      fragmentShader={`
        varying vec2 p;
        uniform float angle;
        uniform float glow;
        float stroke(float d,float w){
          float span=max(.004,fwidth(d)*.8);
          return 1.-smoothstep(w-span,w+span,abs(d));
        }
        void main(){
          float r=length(p);
          float a=atan(p.y,p.x) - angle;
          vec2 q=vec2((fract(a*1.4323945+.5)-.5)*1.46,r-2.10);
          float marks=stroke(abs(q.x)+abs(q.y)-.273,.017) + stroke(length(q)-.059,.024);
          float bands=stroke(r-2.62,.029)+stroke(r-2.49,.011)+stroke(r-1.69,.022)+stroke(r-1.59,.012);
          float ticks=stroke(r-2.56,.041)*smoothstep(.48,.65,cos(108.*a));
          float lotus=stroke(r-.98-.34*cos(a*9.),.013) + stroke(r-.98+.34*cos(a*9.),.013);
          float coverage=clamp(bands+marks+ticks+lotus,0.,1.);
          gl_FragColor=vec4(vec3(1.35,.68,.21)*glow,coverage*.92);
          #include <colorspace_fragment>
        }`} />
  </mesh>
}
