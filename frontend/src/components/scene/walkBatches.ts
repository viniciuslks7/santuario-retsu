import { createContext, useContext, useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import { Box3, Frustum, Matrix4, Vector3, type BufferAttribute, type BufferGeometry, type Camera, type InstancedMesh, type Mesh } from 'three'

type Batch = {
  mesh: Mesh
  bounds: Box3[]
  select: (from: number, to: number) => void
  commit: (count: number, changed: boolean, last: number) => void
  restore: () => void
}

type Update = (viewProjection: Matrix4, view: Frustum, camera: Camera) => void
export const WalkBatches = createContext<Set<Update> | null>(null)

// Run once with the final camera and world matrices, before Three uploads the
// instance/index buffers. A walk never trims a cinematic shadow or reflection pass.
export function useWalkBatches(enabled: boolean) {
  const scene = useThree(s => s.scene)
  const batches = useMemo(() => new Set<Update>(), [])
  useLayoutEffect(() => {
    if (!enabled) return
    const previous = scene.onBeforeRender
    const viewProjection = new Matrix4(), view = new Frustum()
    scene.onBeforeRender = function (...args) {
      previous.apply(this, args)
      const camera = args[2]
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      view.setFromProjectionMatrix(viewProjection)
      for (const update of batches) update(viewProjection, view, camera)
    }
    return () => { scene.onBeforeRender = previous }
  }, [scene, enabled, batches])
  return enabled ? batches : null
}

// Conservative local-space boxes keep every intersecting primitive, in its
// original order. Avoid repacking or uploading if the visible subset is stable.
function register(batches: Set<Update>, batch: Batch) {
  const { bounds, mesh } = batch
  const previous = new Matrix4().multiplyScalar(0)
  const clip = new Matrix4()
  const frustum = new Frustum()
  const slots = Int32Array.from(bounds, (_,i) => i)
  const update = (vp: Matrix4) => {
    clip.multiplyMatrices(vp, mesh.matrixWorld)
    if (previous.equals(clip)) return
    previous.copy(clip)
    frustum.setFromProjectionMatrix(clip)
    let n = 0, changed = false
    for (let i = 0; i < bounds.length; i++) {
      if (!frustum.intersectsBox(bounds[i])) continue
      if (slots[n] !== i) {
        batch.select(i,n)
        slots[n] = i
        changed = true
      }
      n++
    }
    batch.commit(n, changed, slots[n-1])
  }
  batches.add(update)
  return () => {
    batches.delete(update)
    batch.restore()
  }
}

function upload(attribute: BufferAttribute, length: number) {
  // A hidden batch may still have an upload pending when it re-enters view.
  const pending = attribute.updateRanges[0]?.count ?? 0
  attribute.clearUpdateRanges()
  attribute.addUpdateRange(0, Math.max(pending,length))
  attribute.needsUpdate = true
}

export function registerInstances(batches: Set<Update>, mesh: InstancedMesh) {
  const { count, geometry, instanceMatrix, instanceColor } = mesh
  const transforms = instanceMatrix.array.slice()
  const colors = instanceColor?.array.slice()
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const matrix = new Matrix4()
  const bounds = Array.from({ length: count }, (_,i) => {
    mesh.getMatrixAt(i, matrix)
    return geometry.boundingBox!.clone().applyMatrix4(matrix).expandByScalar(.001)
  })
  function refresh(n: number) {
    upload(instanceMatrix,n * 16)
    if (instanceColor) upload(instanceColor,n * 3)
  }
  return register(batches,{
    mesh, bounds,
    select(i,k) {
      for (let j=0; j<16; j++) instanceMatrix.array[k*16+j] = transforms[i*16+j]
      if (colors && instanceColor) for (let j=0; j<3; j++) instanceColor.array[k*3+j] = colors[i*3+j]
    },
    commit(n,changed) {
      mesh.count = n
      if (changed) refresh(n)
    },
    restore() {
      instanceMatrix.array.set(transforms)
      if (colors && instanceColor) instanceColor.array.set(colors)
      mesh.count = count
      refresh(count)
    },
  })
}

// Only for a mesh owning its entire indexed geometry. Vertices, normals and
// UVs stay untouched, so the original dune surface still matches footsteps.
export function useWalkTiles(geometry: BufferGeometry, triangles: number) {
  const ref = useRef<Mesh>(null)
  const batches = useContext(WalkBatches)
  useLayoutEffect(() => {
    const mesh = ref.current, index = geometry.index
    if (!batches || !mesh || !index) return
    const raw = index.array.slice()
    const { start, count } = geometry.drawRange
    const stride = triangles * 3
    const p = new Vector3(), positions = geometry.attributes.position
    const chunks = Array.from({ length: Math.ceil(raw.length / stride) }, (_,i) =>
      raw.subarray(i*stride,(i+1)*stride))
    const bounds = chunks.map(chunk => {
      const box = new Box3()
      for (let i=0; i<chunk.length; i++) box.expandByPoint(p.fromBufferAttribute(positions,chunk[i]))
      return box.expandByScalar(.001)
    })
    return register(batches,{
      mesh, bounds,
      select(i,k) { index.array.set(chunks[i], k*stride) },
      commit(n,changed,last) {
        const length = n ? (n-1)*stride + chunks[last].length : 0
        geometry.setDrawRange(0,length)
        if (changed) upload(index,length)
      },
      restore() {
        index.array.set(raw)
        upload(index,raw.length)
        geometry.setDrawRange(start,count)
      },
    })
  },[batches, geometry, triangles])
  return ref
}
