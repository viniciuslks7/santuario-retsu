import { DoubleSide, ShaderMaterial } from 'three'

// A warm, narrow edge light and a cool reflected shadow frame each silhouette.
// Ink and hatching follow the material through the gesture, including on the sleeve.
export function celMaterial() {
  return new ShaderMaterial({
    vertexColors: true, side: DoubleSide, toneMapped: false,
    uniforms: { night: { value: 0 }, lantern: { value: 0 } },
    vertexShader: `
      #include <common>
      #include <morphtarget_pars_vertex>
      varying vec3 pigment;
      varying vec3 n;
      varying vec3 eye;
      varying vec3 cloth;
      varying vec3 keyDirection;
      void main(){
        #include <beginnormal_vertex>
        #include <morphnormal_vertex>
        #include <begin_vertex>
        #include <morphtarget_vertex>
        vec4 p = modelViewMatrix * vec4(transformed, 1.);
        eye = -p.xyz;
        n = normalMatrix * objectNormal;
        cloth = position;
        keyDirection = (viewMatrix * vec4(-.52,.79,-.33,0.)).xyz;
        pigment = color;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 pigment;
      varying vec3 n;
      varying vec3 eye;
      varying vec3 cloth;
      varying vec3 keyDirection;
      uniform float night;
      uniform float lantern;
      void main(){
        vec3 normal = normalize(n);
        vec3 v = normalize(eye);
        float key = dot(normal, normalize(keyDirection + vec3(-.22,.22,.84)));
        float incidence = abs(dot(normal, v));
        float line = smoothstep(.02,.19,incidence);
        float lit = smoothstep(-.08,-.034,key);
        float light = smoothstep(.54,.61,key);
        float weave = dot(cloth, vec3(78.,-47.,55.));
        float hatch = smoothstep(.82,.97,fract(weave)) * (1. - smoothstep(.16,.55,fwidth(weave)));
        vec3 textile = mix(vec3(.46,.43,.55),vec3(.89,.81,.81),lit);
        textile += vec3(.25,.23,.18)*light;
        textile *= 1. - hatch * (1. - lit) * .16;
        vec3 shade = mix(vec3(1.07,1.,.94), vec3(.42,.56,.86),night);
        vec3 glow = mix(vec3(1.,.53,.2),vec3(.35,.58,1.),night);
        float rim = (1. - smoothstep(.1,.40,incidence))*smoothstep(.02,.5,key);
        vec3 ink = pigment * shade * textile + glow * rim * .17;
        ink += lantern * (.14 + .6*pigment) * vec3(1.,.49,.11) * max(0.,dot(normal,vec3(-.6,-.4,.6)));
        gl_FragColor = vec4(mix(vec3(.009,.006,.016),ink,line),1.);
        #include <colorspace_fragment>
      }`,
  })
}
