import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { InstancedMesh, Object3D, Vector3 } from 'three'
import { duneSegments, duneSurfaceHeight } from '../../lib/dunes'
import { gustStrength, stormIntensity } from '../../lib/storm'
import { useExperienceSettings } from '../../store/useExperienceSettings'
import { useFreeWalk } from '../../store/useFreeWalk'
import { useTrail } from '../../store/useTrail'

const count = 32
const up = new Vector3(0,1,0)

export function Footprints() {
  const mesh = useRef<InstancedMesh>(null)
  const segments = useExperienceSettings(s => duneSegments(s.quality === 'cinematic'))
  const reduced = useExperienceSettings(s => s.reducedMotion)
  const state = useMemo(() => ({
    previous: new Vector3(), normal: new Vector3(), next: 0, elapsed: 0, ready: false,
    prints: Array.from({length: count}, () => ({ pose: new Object3D(), time: -100 })),
  }), [])
  useFrame(({camera,clock}, delta) => {
    const batch = mesh.current
    if (!batch) return
    const free = useFreeWalk.getState()
    if (free.examining || free.talking || useTrail.getState().inspecting) return
    const {x,z} = camera.position
    const { previous, normal, prints } = state
    const dx = x - previous.x, dz = z - previous.z
    const distance = Math.hypot(dx,dz)
    state.elapsed += Math.min(.1,delta) * (1 + gustStrength(clock.elapsedTime)*.45 + stormIntensity.value*3)
    if (distance > 2.5 || !state.ready) {
      previous.set(x,0,z)
      state.ready = true
    } else if (distance > (free.running ? 1.08 : .76)) {
      const print = prints[state.next]
      const side = state.next % 2 ? -.104 : .104
      const px = previous.x + side*dz/distance, pz = previous.z - side*dx/distance
      const ground = (u: number,v: number) => duneSurfaceHeight(u,v,segments)
      print.pose.position.set(px,ground(px,pz)+.014,pz)
      normal.set(ground(px-.08,pz)-ground(px+.08,pz),.16,ground(px,pz-.08)-ground(px,pz+.08)).normalize()
      print.pose.quaternion.setFromUnitVectors(up,normal)
      print.pose.rotateY(Math.atan2(dx,dz)+side*.55)
      print.pose.rotateX(-Math.PI/2)
      print.time = state.elapsed
      state.next = (state.next+1) % count
      previous.set(x,0,z)
    }
    let alive = 0
    for (const {time,pose} of prints) {
      const life = 1 - (state.elapsed-time)/24
      if (life <= 0) continue
      pose.scale.set(.18,.36,reduced ? 1 : life)
      pose.updateMatrix()
      batch.setMatrixAt(alive++,pose.matrix)
    }
    batch.count = alive
    if (alive) batch.instanceMatrix.needsUpdate = true
  })
  return <instancedMesh ref={mesh} count={0} args={[undefined, undefined, count]} frustumCulled={false} raycast={() => null}>
    <planeGeometry />
    <shaderMaterial transparent depthWrite={false} vertexShader={`
      varying vec2 point;
      varying float life;
      void main() {
        point = uv;
        life = length(instanceMatrix[2].xyz);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`} fragmentShader={`
      varying vec2 point;
      varying float life;
      void main() {
        float toe = length((point - vec2(.50,.32))*vec2(2.12,3.42));
        float heel = length((point - vec2(.50,.80))*vec2(2.56,5.50));
        float edge = min(toe,heel);
        float grain = fract(sin(dot(floor(point*64.),vec2(45.12,64.58)))*2345.8);
        gl_FragColor = vec4(.065,.035,.016,(1.-smoothstep(.65,1.,edge))*(.28+grain*.26)*life);
        #include <colorspace_fragment>
      }`} />
  </instancedMesh>
}
