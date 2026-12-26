import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, Vector3 } from 'three'

// One periodic noise tile replaces per-fragment cloud and lunar noise loops. The
// coarse and fine fields stay separate so the wisps can drift over the banks.
function weatherMap() {
  const size = 256
  const packed = new Uint8Array(size * size * 4)
  const field = new Float32Array(size * size)
  let seed = 19171
  for (let i = 0; i < field.length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0
    field[i] = seed / 4294967296
  }
  function cloud(x: number, y: number, cells: number) {
    const u = x * cells / size, v = y * cells / size
    const x0 = Math.floor(u), y0 = Math.floor(v), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells
    const a = u - x0, b = v - y0
    const sx = a * a * (3 - 2 * a), sy = b * b * (3 - 2 * b)
    const top = field[y0 * size + x0] * (1 - sx) + field[y0 * size + x1] * sx
    const bottom = field[y1 * size + x0] * (1 - sx) + field[y1 * size + x1] * sx
    return top * (1 - sy) + bottom * sy
  }
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x
    const mass = .67 * cloud(x,y,5) + .33 * cloud(x,y,11)
    const veil = .54 * cloud(x,y,23) + .28 * cloud(x,y,46) + .18 * cloud(x,y,92)
    packed[i * 4] = 255 * (.65 * mass + .35 * veil)
    packed[i * 4 + 1] = 255 * veil
    packed[i * 4 + 2] = 255 * field[i]
    packed[i * 4 + 3] = 255
  }
  const texture = new DataTexture(packed, size, size)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

export function makeSkyUniforms(sun: Vector3, moon: Vector3) {
  return {
    weather: { value: weatherMap() }, sun: { value: sun }, moon: { value: moon },
    drift: { value: 0 }, noon: { value: 0 }, night: { value: 0 }, dust: { value: 0 },
  }
}

// Skybox at optical infinity. Ignore translation, retain the exact camera frustum
// (it is off-centre during the gamebook conversations).
export const skyVertex = `
  varying vec3 direction;
  void main() {
    direction = position;
    vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
    gl_Position = p.xyww;
  }
`

export const skyFragment = `
  varying vec3 direction;
  uniform vec3 sun, moon;
  uniform sampler2D weather;
  uniform float noon, night, drift, dust;

  // Painted colours in display space, converted to linear light before compositing.
  vec3 palette(vec3 sunset, vec3 day, vec3 midnight) {
    return mix(mix(sunset, day, noon), midnight, night);
  }

  void main() {
    vec3 ray = normalize(direction);
    float h = max(0.,ray.y);
    float sunDistance = length(ray - sun);
    float moonDistance = length(ray - moon);
    float amber = max(0.,1. - sunDistance * .99);
    float clear = 1. - night;

    vec3 low = palette(vec3(1.,.734,.478), vec3(.937,.882,.74), vec3(.338,.383,.568));
    vec3 mid = palette(vec3(.88,.448,.354), vec3(.412,.699,.837), vec3(.104,.161,.36));
    vec3 zenith = palette(vec3(.23,.26,.48), vec3(.096,.31,.607), vec3(.021,.028,.129));
    vec3 color = mix(low, mid, smoothstep(-.04,.32,h));
    color = mix(color, zenith, smoothstep(.12,.87,h));

    // A sparing diagonal wash behind the points of the summer sky.
    float arc = abs(dot(ray, vec3(.568,-.625,.535)));
    vec3 haze = texture2D(weather, ray.xy*.54 + ray.z*.15).rgb;
    float band = max(0.,1.-arc*2.94);
    color += vec3(.11,.124,.194) * band * band * night * smoothstep(.08,.64,h) *
      (.34 + haze.x + .75 * haze.y);

    float scatter = clear * (.45 + .55 * (1.-noon));
    color += vec3(.24,.22,.056) * amber * amber * scatter;
    color += vec3(.092,.164,.29) * night * exp(-moonDistance * 4.65);

    // Two layers of streaked cirrus sampled on a high plane, with a warm
    // under-edge along the sunward side. Both fade out towards the horizon.
    vec2 sky = ray.xz / (h + .11);
    vec2 offset = vec2(drift,0.);
    vec3 cloud = texture2D(weather, sky*vec2(.071,.153) - offset).rgb;
    vec3 streak = texture2D(weather, sky*vec2(.123,.358) - offset*1.53 + .48).rgb;
    float density = .7 * cloud.r + .08 * cloud.g + .22 * streak.g;
    float shape = smoothstep(.496,.575,density);
    float rim = smoothstep(.504,.544,density) * (1. - smoothstep(.544,.601,density));
    float high = smoothstep(.625,.698,streak.r) * .22;
    float cover = smoothstep(.066,.20,h) * (1. - smoothstep(.68,1.,h));
    vec3 shade = palette(vec3(.52,.279,.339),vec3(.748,.82,.90),vec3(.085,.12,.264));
    vec3 sheen = palette(vec3(1.,.675,.402),vec3(1.,.977,.91),vec3(.37,.49,.70));
    shade = mix(shade, sheen, .21 + .33 * cloud.g + .25 * smoothstep(.56,.68,density));
    color = mix(color, shade, shape * cover * (.66 - .34 * night));
    color = mix(color, sheen, (high + rim * (.28 + .26 * amber)) * cover * (1. - night*.76));

    float sunCore = 1. - smoothstep(.033,.0355,sunDistance);
    float aureole = exp(-sunDistance * 13.) + .34 * exp(-sunDistance * 37.);
    color += scatter * vec3(.54,.55,.32) * aureole;
    color = mix(color, vec3(1.22,1.115,.92), sunCore * clear);

    // Lunar maria are attached to the disk in angular coordinates, not screen UV.
    vec3 lunarRight = normalize(vec3(moon.z,0.,-moon.x));
    vec2 uv = vec2(dot(ray,lunarRight),dot(ray,cross(moon,lunarRight))) / .038;
    float radius = moonDistance / .038;
    vec2 lunar = texture2D(weather, uv*.32 + .51).rg;
    vec2 relief = uv + (lunar - .5) * .47;
    float mare = min(length(relief-vec2(.255,.23))-.34, length(relief-vec2(-.32,.16))-.21);
    mare = min(mare,length(relief-vec2(.35,-.196))-.23);
    float maria = (1. - smoothstep(-.09,.06,mare)) * (.52 + .48*lunar.y);
    vec3 silver = vec3(.934,.987,1.075) - vec3(.192,.143,.091) * maria + .125*(lunar.x-.55);
    silver -= vec3(.16,.125,.074) * smoothstep(.45,.97,radius) * max(0.,uv.x);
    color += vec3(.12,.18,.27) * night * exp(-moonDistance * 16.);
    color = mix(color, silver, (1. - smoothstep(.97,1.03,radius)) * night);

    // The last silhouettes are beyond the existing three-dimensional foothills.
    // Erode their profiles in azimuth so that the horizon stays continuous at 360°.
    vec2 compass = normalize(ray.xz + vec2(.00001));
    vec2 ridge = texture2D(weather, compass*.69).rg;
    float basin = 1. - smoothstep(.88,.998,dot(compass,normalize(sun.xz)));
    float elevation = (.026 + .219*ridge.x + .047*ridge.y) * (.32 + .68 * basin);
    vec3 distant = palette(vec3(.643,.38,.365),vec3(.567,.646,.717),vec3(.123,.16,.319));
    color = mix(color,distant,.50 * (1.-smoothstep(elevation-.0015,elevation+.0015,ray.y)));

    vec3 veil = mix(vec3(.762,.538,.338),vec3(.24,.284,.404),night);
    color = mix(color, veil, dust * (.93-.57*smoothstep(.08,.7,h)));
    // Dither the long twilight gradients, particularly on an 8-bit phone screen.
    color += (fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584)))) - .5) / 255.;
    gl_FragColor = vec4(pow(max(color,vec3(0.)),vec3(2.2)),1.);
    #include <colorspace_fragment>
  }
`
