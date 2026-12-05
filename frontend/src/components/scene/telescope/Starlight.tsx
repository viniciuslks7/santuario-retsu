import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useExperienceSettings } from '../../../store/useExperienceSettings'
import type { starProfile } from './optics'
import { GeometryAttachment } from '../GeometryAttachment'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'

type Profile = ReturnType<typeof starProfile>

const vertex = `
  attribute float diameter;
  attribute float spin;
  varying vec3 spectrum;
  varying float angle;
  varying float flicker;
  uniform float pixelRatio;
  uniform float time;
  void main() {
    spectrum = color;
    angle = spin;
    flicker = 1. + .045 * sin(time * .85 + diameter);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    gl_PointSize = diameter * pixelRatio;
  }
`

const fragment = `
  varying vec3 spectrum;
  varying float angle;
  varying float flicker;
  void main() {
    vec2 uv = gl_PointCoord * 2. - 1.;
    vec2 p = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
    float r = length(p);
    if (r > 1.) discard;
    float core = exp(-dot(p, p) * 280.);
    float photosphere = exp(-dot(p, p) * 37.);
    float halo = exp(-r * 4.7) * (1. - smoothstep(.65, 1., r));
    float longRay = exp(-abs(p.x) * 113.) * exp(-abs(p.y) * 3.5);
    float crossRay = exp(-abs(p.y) * 117.) * exp(-abs(p.x) * 4.6);
    float light = min(1., (.48 * halo + .66 * photosphere + .85 * core
      + .42 * (longRay + crossRay) * (1. - smoothstep(.75, 1., r))) * flicker);
    gl_FragColor = vec4(mix(spectrum, vec3(1.), min(1., core + .45 * photosphere)), light);
    #include <colorspace_fragment>
  }
`

export function Starlight({ positions, profiles, diameter }: {
  positions: THREE.BufferAttribute
  profiles: Profile[]
  diameter: number
}) {
  const reduced = useExperienceSettings((s) => s.reducedMotion)
  const ratio = useThree((s) => s.viewport.dpr)
  const material = useRef<THREE.ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ time: { value: 0 }, pixelRatio: { value: ratio } }), [ratio])
  const geometry = useMemo(() => makeBufferGeometry(positions, {
    color: new THREE.Float32BufferAttribute(profiles.flatMap(({ color }) => color.toArray()), 3),
    diameter: new THREE.Float32BufferAttribute(profiles.map(({ strength }) => diameter * strength), 1),
    spin: new THREE.Float32BufferAttribute(profiles.map(({ angle }) => angle), 1),
  }), [positions, profiles, diameter])
  useFrame(({ clock }) => {
    if (material.current) material.current.uniforms.time.value = reduced ? 0 : clock.elapsedTime
  })
  return <points frustumCulled={false} renderOrder={4}>
    <GeometryAttachment geometry={geometry} />
    <shaderMaterial ref={material} vertexColors uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
      transparent depthWrite={false} fog={false} toneMapped={false} blending={THREE.AdditiveBlending} />
  </points>
}
