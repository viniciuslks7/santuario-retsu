import { useEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CONSTELLATION_ORDER, type ConstellationId } from '../../data/constellations'
import skyImage from '../../assets/ceu-do-observatorio.webp'

const fragment = `
  uniform sampler2D sky;
  uniform float exposed;
  uniform vec2 framing;
  uniform mat2 orientation;
  uniform vec2 offset;
  varying vec2 vUv;
  void main() {
    vec2 local = vUv - .5;
    vec2 uv = orientation * (local * framing * .86) + .5 + offset;
    vec3 field = texture2D(sky, uv).rgb * exposed;
    float edge = smoothstep(.27, .76, length(local * vec2(1., .87)));
    vec3 silver = field * (1. - .36 * edge) + vec3(.0023, .0043, .009);
    gl_FragColor = vec4(silver, 1.);
    #include <colorspace_fragment>
  }
`

/** The diffuse exposure is photographic. Every named point, label and
 * connecting filament is added by the telescope at its own 3D position. */
export function LensSky({ chapter }: { chapter: ConstellationId }) {
  const size = useThree((state) => state.size)
  const invalidate = useThree((state) => state.invalidate)
  const material = useRef<THREE.ShaderMaterial>(null)
  const aspect = size.width / Math.max(1, size.height)
  const uniforms = useMemo(() => ({
    sky: { value: null as THREE.Texture | null },
    exposed: { value: 0 },
    framing: { value: new THREE.Vector2(1, 1) },
    orientation: { value: new THREE.Matrix2() },
    offset: { value: new THREE.Vector2() },
  }), [])
  useEffect(() => {
    let active = true
    const texture = new THREE.TextureLoader().load(skyImage, () => {
      if (!active || !material.current) return
      material.current.uniforms.sky.value = texture
      material.current.uniforms.exposed.value = 1
      invalidate()
    })
    texture.colorSpace = THREE.SRGBColorSpace
    return () => { active = false; texture.dispose() }
  }, [invalidate])
  useEffect(() => {
    if (!material.current) return
    const index = CONSTELLATION_ORDER.indexOf(chapter)
    const turn = Math.floor(index / 2) * Math.PI / 2
    const mirror = index % 2 ? -1 : 1
    const values = material.current.uniforms
    values.framing.value.set(Math.min(1, aspect), Math.min(1, 1 / aspect))
    values.orientation.value.set(mirror * Math.cos(turn), -Math.sin(turn), mirror * Math.sin(turn), Math.cos(turn))
    values.offset.value.set(Math.sin(index * 1.9) * .055, Math.cos(index * 1.7) * .05)
    invalidate()
  }, [aspect, chapter, invalidate])
  return <mesh name="Vidro do observatório" frustumCulled={false} renderOrder={-100}>
    <planeGeometry args={[2, 2]} />
    <shaderMaterial ref={material} uniforms={uniforms} depthTest={false} depthWrite={false} toneMapped={false}
      vertexShader={`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`}
      fragmentShader={fragment} />
  </mesh>
}
