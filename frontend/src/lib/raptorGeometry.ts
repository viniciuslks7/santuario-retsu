import { BufferGeometry, Float32BufferAttribute } from 'three'

type Point = readonly [number, number, number]

function featherForm(perimeter: readonly Point[], top: Point, bottom: Point) {
  const vertices = []
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i]
    const b = perimeter[(i + 1) % perimeter.length]
    vertices.push(...a, ...top, ...b, ...b, ...bottom, ...a)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function createRaptorGeometry() {
  const body = featherForm([
    [0, -.024, .9],
    [.145, 0, .61],
    [.23, 0, .19],
    [.21, 0, -.40],
    [.29, 0, -.99],
    [0, 0, -.83],
    [-.29, 0, -.99],
    [-.21, 0, -.40],
    [-.23, 0, .19],
    [-.145, 0, .61],
  ], [0, .18, .30], [0, -.11, .09])
  const wing = featherForm([
    [0, 0, .35],
    [.58, .06, .44],
    [1.13, .09, .32],
    [1.9, .11, .18],
    [1.67, .08, -.03],
    [1.86, .09, -.13],
    [1.53, .06, -.22],
    [1.59, .04, -.36],
    [1.26, .025, -.32],
    [1.22, .01, -.48],
    [.64, -.025, -.39],
    [.02, -.015, -.40],
  ], [.57, .105, .12], [.55, -.04, .03])
  return { body, wing }
}
