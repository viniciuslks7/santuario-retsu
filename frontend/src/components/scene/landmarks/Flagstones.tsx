import { useEffect, useMemo } from 'react'
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from 'three'
import { SceneryInstances, type SceneryPiece } from '../SceneryInstances'

// Three rings share the same irregular, chipped outline. The underside stays buried.
function cutStone() {
  const rim = [[-.43,-.5],[-.5,-.4],[-.49,.46],[-.41,.49],[.45,.5],[.5,.43],[.49,-.45],[.39,-.5]]
  const pos: number[] = [], tint: number[] = [], uv: number[] = [], index: number[] = []
  const profile = [[-.5,1,.43],[.28,1,.84],[.5,.925,1.14]]
  profile.forEach(([y,scale,shade], row) => {
    rim.forEach(([x,z], col) => {
      pos.push(x * scale, y, z * scale)
      tint.push(shade,shade,shade)
      uv.push(x * scale + .5, z * scale + .5)
      if (!row) return
      const i = (row-1)*8 + col, j = (row-1)*8 + (col+1)%8
      index.push(i,j,i+8, i+8,j,j+8)
    })
  })
  for (let i=1; i<7; i++) index.push(16,16+i,17+i)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position',new Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',new Float32BufferAttribute(tint,3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

function sandstone(seal: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const pen = canvas.getContext('2d')
  if (!pen) return null
  const grain = pen.createImageData(128,128)
  let seed = 327
  for (let y=0; y<128; y++) for (let x=0; x<128; x++) {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0
    const vein = Math.sin(x*.182+y*.35+Math.sin(x*.09)*1.83)
    const edge = Math.min(x,y,127-x,127-y)
    const tone = 218 + (seed >>> 27) + 5*vein - (edge < 4 ? 26 : 0)
    const i = (y*128 + x)*4
    grain.data[i] = grain.data[i+1] = grain.data[i+2] = tone
    grain.data[i+3] = 255
  }
  pen.putImageData(grain,0,0)
  if (seal) {
    pen.translate(64,64)
    for (const offset of [1,-1]) {
      pen.translate(0,offset)
      pen.strokeStyle = offset > 0 ? '#fff2cf' : '#8f796a'
      pen.lineWidth = 1.6
      for (const r of [5,33,37]) {
        pen.beginPath()
        pen.arc(0,0,r,0,Math.PI*2)
        pen.stroke()
      }
      for (let n=0; n<9; n++) {
        pen.beginPath()
        pen.moveTo(0,6)
        pen.bezierCurveTo(-8,16,-4,23,0,29)
        pen.bezierCurveTo(4,23,8,16,0,6)
        pen.stroke()
        pen.rotate(Math.PI*2/9)
      }
    }
  }
  const map = new CanvasTexture(canvas)
  map.colorSpace = SRGBColorSpace
  map.anisotropy = 2
  return map
}

export function Flagstones({ pieces }: { pieces: SceneryPiece[] }) {
  const stone = useMemo(() => cutStone(), [])
  const maps = useMemo(() => [sandstone(false), sandstone(true)], [])
  const batches = useMemo(() => {
    const lanes: SceneryPiece[][] = [[],[]]
    // Groups of three are left, centre and right on all three approaches.
    pieces.forEach((p,i) => lanes[i % 12 === 4 ? 1 : 0].push(p))
    return lanes
  },[pieces])
  useEffect(() => () => {
    stone.dispose()
    for (const map of maps) map?.dispose()
  }, [stone,maps])
  return <>{batches.map((tiles,i) => (
    <SceneryInstances key={i} pieces={tiles} receiveShadow>
      <primitive attach="geometry" object={stone} />
      <meshStandardMaterial vertexColors map={maps[i]} roughness={.96} flatShading />
    </SceneryInstances>
  ))}</>
}
