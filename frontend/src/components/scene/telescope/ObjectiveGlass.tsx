import { useMemo } from 'react'

/** Reflection at the curved air/glass interface plus the green-blue coating
 * visible in transmitted light. Only the small objective uses this shader. */
export function ObjectiveGlass({ registered }: { registered: number }) {
  const uniforms = useMemo(() => ({ light: { value: .23 + registered * .027 } }), [registered])
  return <mesh scale={[.47, .47, .12]}>
    <sphereGeometry args={[1, 32, 16]} />
    <shaderMaterial uniforms={uniforms}
      vertexShader={`varying vec3 viewNormal; varying vec3 eye; varying vec2 pupil;
        void main() {
          vec4 p = modelViewMatrix * vec4(position, 1.);
          viewNormal = normalMatrix * normal; eye = -p.xyz; pupil = position.xy;
          gl_Position = projectionMatrix * p;
        }`}
      fragmentShader={`varying vec3 viewNormal; varying vec3 eye; varying vec2 pupil; uniform float light;
        void main() {
          vec3 n = normalize(viewNormal), v = normalize(eye);
          vec3 r = reflect(-v, n);
          float rim = pow(1. - max(dot(v, n), 0.), 2.);
          float horizon = smoothstep(-.34, .4, r.y + r.x * .22);
          vec3 glass = mix(vec3(.010,.039,.052), vec3(.040,.23,.25), horizon);
          glass *= 1. - .82 * smoothstep(.15, 1., length(pupil));
          float coating = pupil.y - .28 - pupil.x * .28 + dot(pupil, pupil) * .21;
          glass += vec3(.11,.30,.25) * exp(-16. * abs(coating)) * (1. - smoothstep(.58,.96,length(pupil)));
          vec2 flare = (pupil - vec2(-.36,.21)) * vec2(4.,14.);
          glass += vec3(.63,.84,.71) * exp(-dot(flare, flare));
          float ridge = r.y + .27 * r.x + .21 + .1 * sin(r.x * 6.);
          glass += vec3(.16,.21,.18) * exp(-18. * abs(ridge));
          float glint = pow(max(dot(r, normalize(vec3(-.48,.67,.76))), 0.), 140.);
          glass += vec3(.99,.85,.63) * glint + vec3(.14,.33,.33) * rim;
          gl_FragColor = vec4(glass + vec3(.012,.08,.07) * light, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`} />
  </mesh>
}
