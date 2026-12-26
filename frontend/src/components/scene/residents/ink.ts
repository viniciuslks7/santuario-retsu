import { DoubleSide, ShaderMaterial, Vector3, type Texture } from 'three'
import { skyLight } from '../../../lib/storm'

// The sun and moon come from the desert. Retain enough reflected light from
// the sand to read a face on the opposite side of the path.
const vertexLight = `
  uniform vec3 sunlight;
  uniform float lantern;
  uniform vec3 wick;
  varying vec3 n;
  varying vec3 eye;
  varying vec3 keyDirection;
  varying vec3 wickDirection;
  void setLighting(vec3 vertex, vec3 surface) {
    vec4 p = modelViewMatrix * vec4(vertex, 1.);
    eye = -p.xyz;
    n = normalMatrix * surface;
    vec3 key = (viewMatrix * vec4(sunlight,0.)).xyz;
    keyDirection = normalize(key * .76 + vec3(-.28,.36,.89));
    if (lantern > 0.) wickDirection = (viewMatrix * vec4(wick,1.)).xyz - p.xyz;
    else wickDirection = vec3(0.);
    gl_Position = projectionMatrix * p;
  }`

const pigmentLight = `
  varying vec3 n;
  varying vec3 eye;
  varying vec3 keyDirection;
  varying vec3 wickDirection;
  uniform float night;
  uniform float lantern;
  // The glow follows the source in Chosen's hand and falls off behind her.
  vec3 lamplight(vec3 normal) {
    if (lantern <= 0.) return vec3(0.);
    float d2 = dot(wickDirection,wickDirection);
    float front = dot(normal,wickDirection) * inversesqrt(max(.002,d2));
    return vec3(1.,.44,.105) * (lantern * (.14 + .86 * max(0.,front)) / (.52 + 4.8*d2));
  }`

export function celMaterial() {
  return new ShaderMaterial({
    vertexColors: true, side: DoubleSide, toneMapped: false,
    uniforms: {
      sunlight: { value: skyLight.direction }, night: { value: 0 },
      lantern: { value: 0 }, wick: { value: new Vector3() },
    },
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      ${vertexLight}
      varying vec3 pigment;
      varying vec3 cloth;
      void main(){
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        setLighting(transformed, objectNormal);
        cloth = position;
        pigment = color;
      }`,
    fragmentShader: `
      ${pigmentLight}
      varying vec3 pigment;
      varying vec3 cloth;
      void main(){
        vec3 normal = normalize(n);
        vec3 v = normalize(eye);
        float key = dot(normal, keyDirection);
        float incidence = abs(dot(normal, v));
        float line = smoothstep(.015,.175,incidence);
        float penumbra = clamp(.68*fwidth(key),.027,.16);
        float lit = smoothstep(-.075-penumbra,-.075+penumbra,key);
        float light = smoothstep(.56-penumbra,.56+penumbra,key);
        float weave = dot(cloth, vec3(78.,-47.,55.));
        float hatch = smoothstep(.82,.97,fract(weave)) * (1. - smoothstep(.16,.55,fwidth(weave)));
        vec3 textile = mix(vec3(.46,.425,.58),vec3(.86,.8,.83),lit);
        textile += vec3(.31,.28,.19)*light;
        textile *= 1. - hatch * (1. - lit) * .19;
        vec3 shade = mix(vec3(1.06,1.,.96),vec3(.47,.59,.92),night);
        vec3 glow = mix(vec3(1.,.59,.3),vec3(.4,.66,1.),night);
        float rim = (1. - smoothstep(.11,.42,incidence))*smoothstep(.02,.5,key);
        vec3 ink = pigment * shade * textile + glow * rim * .16;
        ink += (.22 + .73*pigment) * lamplight(normal);
        gl_FragColor = vec4(mix(vec3(.009,.006,.016),ink,line),1.);
        #include <colorspace_fragment>
      }`,
  })
}

// Keep the features in the illustrated texture. Only a soft ink edge, a
// low-contrast shadow across the temples and reflected light turn with the head.
export function faceMaterial(outfit: ShaderMaterial, drawing: Texture) {
  return new ShaderMaterial({
    toneMapped: false,
    uniforms: { ...outfit.uniforms, portrait: { value: drawing } },
    vertexShader: `
      ${vertexLight}
      varying vec2 printUV;
      void main() {
        printUV = uv;
        setLighting(position,normal);
      }`,
    fragmentShader: `
      ${pigmentLight}
      uniform sampler2D portrait;
      varying vec2 printUV;
      void main() {
        vec3 normal = normalize(n);
        float angle = max(0.,dot(normal,normalize(eye)));
        float shade = smoothstep(-.16,.055,dot(normal,keyDirection));
        vec3 ink = texture2D(portrait,printUV).rgb;
        ink *= mix(vec3(.86,.78,.84),vec3(1.03,1.,.97),shade);
        ink *= mix(vec3(1.),vec3(.59,.67,.88),night);
        ink += (.055+.76*ink) * lamplight(normal);
        gl_FragColor = vec4(mix(vec3(.055,.022,.039),ink,smoothstep(.03,.17,angle)),1.);
        #include <colorspace_fragment>
      }`,
  })
}
