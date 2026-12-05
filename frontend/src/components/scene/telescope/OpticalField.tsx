import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { ConstellationId } from '../../../data/constellations'
import { LENS_EYE, SKY_DIRECTIONS, STAR_DISTANCE } from '../../../lib/skyDirections'
import { LENS_PICK_LAYER, useAperture } from './optics'
import { GeometryAttachment } from '../GeometryAttachment'
import { makeBufferGeometry } from '../../../lib/makeBufferGeometry'

function EyepieceScale({ width, height }: { width: number; height: number }) {
  const divisions = useMemo(() => {
    const vertices: number[] = []
    const rx = Math.min(width / 2 - 8, 650), ry = Math.min(height * .56, 370)
    for (const side of [-1, 1]) {
      const point = (angle: number, inset: number) =>
        [side * (rx - inset) * Math.cos(angle), (ry - inset) * Math.sin(angle), -.4]
      for (let i = -24; i < 24; i++) {
        const a = i * .025
        vertices.push(...point(a, 0), ...point(a + .025, 0))
        if (i % 3 === 0) vertices.push(...point(a, 1), ...point(a, i % 12 === 0 ? 10 : 4))
      }
      vertices.push(...point(.6, 1), ...point(.6, 10))
    }
    return makeBufferGeometry(new Float32Array(vertices))
  }, [width, height])
  return <lineSegments name="Escala angular da lente" renderOrder={1}>
    <GeometryAttachment geometry={divisions} />
    <lineBasicMaterial color="#c8af7b" transparent opacity={.29} toneMapped={false} fog={false} depthWrite={false} />
  </lineSegments>
}

/** A physical tangent plane at the catalogue bearing, graduated in CSS pixels
 * at the eyepiece's focal length. Both luminous marks and their hit surfaces
 * live under this transform. The UI only tells us which rows are unobscured. */
export function OpticalField({ id, children }: { id: ConstellationId; children: ReactNode }) {
  const field = useRef<THREE.Group>(null)
  const raycaster = useThree((s) => s.raycaster)
  useLayoutEffect(() => {
    // Sight through the instrument, even when a foreground metal graduation is
    // within Three's line-picking tolerance of the observer's eye.
    const outside = raycaster.layers.mask
    raycaster.layers.set(LENS_PICK_LAYER)
    return () => { raycaster.layers.mask = outside }
  }, [raycaster])
  const { width, height, centerY } = useAperture()
  const mount = useMemo(() => {
    const center = new THREE.Vector3(...SKY_DIRECTIONS[id]).multiplyScalar(STAR_DISTANCE)
    const eye = new THREE.Vector3(...LENS_EYE)
    const rotation = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, center, new THREE.Vector3(0, 1, 0)))
    return { center, rotation, distance: center.distanceTo(eye), min: new THREE.Vector2(), max: new THREE.Vector2() }
  }, [id])
  useFrame(({ camera, size }) => {
    const group = field.current
    if (!group || !(camera instanceof THREE.PerspectiveCamera) || size.width === 0) return
    camera.getViewBounds(mount.distance, mount.min, mount.max)
    const scale = (mount.max.x - mount.min.x) / size.width
    group.quaternion.copy(mount.rotation)
    group.position.set((mount.min.x + mount.max.x) / 2, mount.max.y - centerY * scale, 0)
      .applyQuaternion(mount.rotation).add(mount.center)
    group.scale.setScalar(scale)
    group.updateMatrixWorld()
  }, -.5)
  return <group name="Plano focal do astrolábio" ref={field}>
    <EyepieceScale width={width} height={height} />
    {children}
  </group>
}
