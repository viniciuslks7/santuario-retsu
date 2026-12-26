import { useEffect, useMemo } from 'react'
import { PlaneGeometry } from 'three'
import { duneSurfaceHeight } from '../../../lib/dunes'

// Drape the contact shadow over the same terrain triangles used to place boots.
// Keep it independent from torso and head rotations.
export function FootShadow({ x, z, segments, scale }: { x: number; z: number; segments: number; scale: number }) {
  const ground = useMemo(() => {
    const g = new PlaneGeometry(1.52*scale,1.25*scale,8,8).rotateX(-Math.PI/2)
    const pos = g.attributes.position
    const height = duneSurfaceHeight(x,z,segments)
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, duneSurfaceHeight(x+pos.getX(i),z+pos.getZ(i),segments)-height+.012)
    }
    return g
  }, [x,z,segments,scale])
  useEffect(() => () => ground.dispose(), [ground])
  return <mesh geometry={ground} position={[x,0,z]} raycast={() => null}>
    <shaderMaterial transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1}
      vertexShader={`
        varying vec2 point;
        void main() {
          point = uv * 2. - 1.;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`}
      fragmentShader={`
        varying vec2 point;
        void main(){
          float d = dot(point, point);
          float umbra = .41*exp(-10.*d) + .19*pow(max(0., 1.-d),2.);
          gl_FragColor = vec4(.012,.005,.018, umbra);
          #include <colorspace_fragment>
        }`} />
  </mesh>
}
