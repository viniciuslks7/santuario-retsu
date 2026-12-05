import {
  ARTIFACT_SEEDS,
  CHOSEN_POSITION,
  pedestalPosition,
  SHRINE_RADIUS,
} from './artifacts'
import { duneHeight } from './dunes'
import type { EncounterId } from '../data/expedition'
import type { ChapterSite } from '../data/investigations'
import type { LiaStage } from '../data/liaEpilogue'

export interface CameraShot {
  position: [number, number, number]
  target: [number, number, number]
}

export const OVERVIEW_SHOT: CameraShot = {
  position: [24, 17, 32],
  target: [0, 3, 0],
}

/** Close do monólito central (a Biblioteca do Fim em miniatura). */
export const CLAN_SHOT: CameraShot = {
  position: [4.5, 5.2, 9.5],
  target: [0, 3.6, 0],
}

/** Direção xz do poente — manter em sincronia com SUN_AXIS do
 *  DesertEnvironment (-0.55, 0, -0.82 normalizado). Usada no contraluz. */
const SUNSET_X = -0.557
const SUNSET_Z = -0.83

/** Desvios por irmão sobre o enquadramento macro padrão — nove closes
 *  idênticos cansam; cada lâmina ganha um ponto de vista com personalidade. */
interface ShotTweak {
  /** desvio angular da câmera em rad (padrão 0.32) */
  angle?: number
  /** altura da câmera (padrão 3.7) */
  height?: number
  /** distância além do SHRINE_RADIUS (padrão 4.2) */
  radius?: number
  /** altura do olhar (padrão 2.9) */
  targetY?: number
}

const SHOT_TWEAKS: Record<string, ShotTweak> = {
  setsuna: { height: 2.5, targetY: 2.6, radius: 3.4 }, // rasante e próximo, como neblina
  lara: { angle: 0.55, height: 4.8 },                  // mergulho agressivo
  iwao: { height: 2.1, targetY: 3.3, radius: 3.8 },    // de baixo pra cima — peso da montanha
  tsumugi: { angle: -0.45, radius: 5.2 },              // recuado, olhar de tecelã
  raizo: { height: 5.4, angle: 0.42 },                 // do alto, de onde cai o trovão
  mizuki: { height: 2.7, targetY: 2.7, angle: -0.3 },  // à flor d'água
  kyoya: { radius: 5.8, height: 4.5, angle: 0.5 },     // distância respeitosa do arquivo proibido
}

/** Enquadramento macro de cada artefato: câmera fora do círculo, levemente
 *  deslocada pro lado, olhando o artefato com o coração do santuário ao fundo. */
export function getShot(siblingId: string): CameraShot {
  if (siblingId === 'chosen') {
    const [cx, cy, cz] = CHOSEN_POSITION
    const camX = cx - 4.6
    const camZ = cz + 4.2
    // Câmera apoiada na superfície da duna, mirando o meio da lâmina
    return {
      position: [camX, duneHeight(camX, camZ) + 2.6, camZ],
      target: [cx, cy + 1.6, cz],
    }
  }
  const seed = ARTIFACT_SEEDS.find((s) => s.id === siblingId)
  if (!seed) return OVERVIEW_SHOT
  const [x, , z] = pedestalPosition(seed.order)
  if (siblingId === 'ranmaru') {
    // Contraluz: câmera no lado oposto ao poente, baixa e olhando pra cima —
    // a lâmina do 8º irmão silhuetada contra o sol
    return {
      position: [x - SUNSET_X * 6.4, 2.3, z - SUNSET_Z * 6.4],
      target: [x, 3.4, z],
    }
  }
  const tweak = SHOT_TWEAKS[siblingId] ?? {}
  const angle = Math.atan2(z, x) + (tweak.angle ?? 0.32)
  const radius = SHRINE_RADIUS + (tweak.radius ?? 4.2)
  return {
    position: [Math.cos(angle) * radius, tweak.height ?? 3.7, Math.sin(angle) * radius],
    target: [x, tweak.targetY ?? 2.9, z],
  }
}


export const LANDMARK_SHOTS: Record<'gate' | 'archive' | 'oasis', CameraShot> = {
  gate: { position: [7, 7, 33], target: [0, 4, 22] },
  archive: { position: [-18, 11, -5], target: [-29, 4, -19] },
  oasis: { position: [19, 9, 22], target: [30, 2, 9] },
}

export const OBSERVATORY_SHOT: CameraShot = {
  position: [5, 8, -9],
  target: [-3, 3.2, -21],
}

export const SPRING_CHANNEL_SHOT: CameraShot = {
  position: [19.6, 10.5, 22.7],
  target: [26.8, 1.2, 12.6],
}

export const ENCOUNTER_SHOTS: Record<EncounterId, CameraShot> = {
  iwao: { position: [6, 7, 34], target: [0, 4.3, 22] },
  setsuna: { position: [-9, 7.1, 31], target: [0, 5.2, 22] },
  lara: { position: [-6, 5.5, 31], target: [1.6, 3.6, 22] },
  tsumugi: { position: [-17, 9, -7], target: [-29, 3.6, -19] },
  raizo: { position: [-17, 6.2, -19], target: [-29, 3.2, -19] },
  kyoya: { position: [-22, 10, -31], target: [-29, 5, -19] },
  mizuki: { position: [23, 7.7, 19], target: [30, 3, 9] },
  haruki: { position: [32, 6.5, 20], target: [31, 2.25, 9] },
  ranmaru: { position: [36, 7, 15], target: [31, 3.9, 9] },
  chosen: { position: [17, 6.5, -7], target: [26, CHOSEN_POSITION[1] + 2.2, -17] },
}

export const FIELD_SHOTS: Record<ChapterSite, CameraShot> = {
  belfry: { position: [0, 3.35, 10.6], target: [0, 2.35, -1.2] },
  palimpsest: { position: [0, 4.4, 10.8], target: [0, 2.3, -1.3] },
  cistern: { position: [0, 5.4, 11.6], target: [0, 1.9, -1.6] },
  chamber: { position: [2.6, 4.45, 12.2], target: [0, 3.25, -1.7] },
}

export const LIA_SHOTS: Record<LiaStage, CameraShot> = {
  watch: { position: [-1.15, 3.4, 8.8], target: [-4.6, 1.44, -2.25] },
  rest: { position: [8.9, 3.9, 5.6], target: [4.15, 1.38, -1.45] },
  map: { position: [1.92, 4.12, 7.65], target: [.35, 1.52, 1.85] },
}
