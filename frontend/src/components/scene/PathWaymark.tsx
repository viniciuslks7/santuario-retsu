import { DoubleSide } from 'three'
import { PATH_STORIES, type PathId } from '../../data/pathStories'
import { usePathChoices } from '../../store/usePathChoices'
import { TrailWaymark } from './TrailWaymark'

const brass = '#bf9760'
const iron = '#514d49'

export function PathWaymark({ path }: { path: PathId }) {
  const answer = usePathChoices(s => s.choices[path])
  const { token, title } = PATH_STORIES[path]
  if (token === 'dish') return <TrailWaymark stop="oasis" saved={answer !== undefined} />
  return <group name={title}>
    <mesh position-y={.2} castShadow receiveShadow>
      <cylinderGeometry args={[.47, .63, .4, 8]} /><meshStandardMaterial color="#816e5d" roughness={.95} flatShading />
    </mesh>
    <group position-y={.41}>
      {token === 'paper' && <group rotation-y={-.28}>
        <mesh position-y={.022}><boxGeometry args={[.72,.044,.51]} /><meshStandardMaterial color="#87624e" /></mesh>
        <mesh position={[0,.06,0]}><boxGeometry args={[.66,.02,.46]} /><meshStandardMaterial color="#efdaa6" /></mesh>
        <group position={[-.32,.071,0]} rotation-z={answer === 1 ? 2.85 : answer === 0 ? .06 : .35}>
          <mesh position-x={.16}><boxGeometry args={[.32,.014,.46]} /><meshStandardMaterial color="#dcc18e" /></mesh>
          {[0,1,2,3].map(i => <mesh key={i} position={[.16,.009,-.12 + i * .074]}><boxGeometry args={[i === 3 ? .13 : .22,.005,.009]} /><meshStandardMaterial color="#735944" /></mesh>)}
        </group>
        <mesh position={[.23,.085,.12]}><cylinderGeometry args={[.055,.06,.018,8]} /><meshStandardMaterial color="#a45b45" /></mesh>
      </group>}
      {(token === 'ribbon' || token === 'bell') && <group>
        <mesh position-y={.43}><cylinderGeometry args={[.035,.065,.86,8]} /><meshStandardMaterial color="#665240" /></mesh>
        <mesh position={[.14,.84,0]}><boxGeometry args={[.40,.056,.06]} /><meshStandardMaterial color={brass} /></mesh>
        {token === 'ribbon' ? <group position={[.015,answer === 1 ? .25 : .76,0]} rotation-z={answer === 0 ? .08 : -.35}>
          <mesh position-x={.23}><planeGeometry args={[.49,.17]} /><meshStandardMaterial color={path === 'bookmark' ? '#a94642' : '#be7447'} side={DoubleSide} /></mesh>
          <mesh position={[.44,-.075,0]} rotation-z={-.29}><planeGeometry args={[.18,.13]} /><meshStandardMaterial color="#e0a16b" side={DoubleSide} /></mesh>
        </group> : <group position={[.27,.84,0]} rotation-z={answer === 0 ? .18 : 0}>
          <mesh position-y={-.15}><cylinderGeometry args={[.012,.012,.30,6]} /><meshStandardMaterial color="#79654a" /></mesh>
          <mesh position-y={-.36}><cylinderGeometry args={[.075,.17,.18,20,1,true]} /><meshStandardMaterial color={brass} side={DoubleSide} metalness={.52} roughness={.44} /></mesh>
          <mesh position-y={-.455}><sphereGeometry args={[.042,10,7]} /><meshStandardMaterial color={iron} /></mesh>
          {answer === 1 && <mesh position-y={-.57}><torusGeometry args={[.085,.015,7,16]} /><meshStandardMaterial color="#bf8763" /></mesh>}
        </group>}
      </group>}
      {token === 'glass' && <group>
        <mesh position-y={.13}><cylinderGeometry args={[.038,.068,.26,9]} /><meshStandardMaterial color={brass} /></mesh>
        <group position-y={.38} rotation={[answer === 1 ? -.84 : -.28, answer === 0 ? -.64 : .25, 0]}>
          <mesh><torusGeometry args={[.25,.031,8,28]} /><meshStandardMaterial color={brass} metalness={.55} roughness={.34} /></mesh>
          <mesh><circleGeometry args={[.24,28]} /><meshStandardMaterial color={path === 'prism' ? '#649bce' : '#9bd1ca'} side={DoubleSide} roughness={.18} metalness={.42} /></mesh>
          <mesh position={[-.07,.075,.008]} rotation-z={-.55}><planeGeometry args={[.22,.016]} /><meshBasicMaterial color="#e5f3db" side={DoubleSide} /></mesh>
        </group>
      </group>}
      {token === 'lamp' && <group rotation-y={answer === 0 ? .8 : -.3}>
        <mesh position-y={.07}><cylinderGeometry args={[.23,.25,.14,8]} /><meshStandardMaterial color={iron} /></mesh>
        <mesh position-y={.30}><cylinderGeometry args={[.15,.18,.36,8]} /><meshStandardMaterial color={answer === undefined ? '#ab9368' : '#efb65e'} emissive="#ef9636" emissiveIntensity={answer === undefined || (path === 'wick' && answer === 1) ? 0 : .75} /></mesh>
        <mesh position-y={.51}><coneGeometry args={[.24,.15,8]} /><meshStandardMaterial color={brass} /></mesh>
        <mesh position-y={.62}><torusGeometry args={[.1,.018,7,16]} /><meshStandardMaterial color={iron} /></mesh>
      </group>}
    </group>
  </group>
}
