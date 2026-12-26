import { ENCOUNTER_IDS, type EncounterId } from './expedition'

interface Resident {
  at: readonly [number, number]
  yaw: number
  height: number
  hair: 'knot' | 'long' | 'bob' | 'crop' | 'waves' | 'tail'
  coat: string
  lining: string
  sash: string
  skin: string
  greeting: string
}

export const residents: Record<EncounterId, Resident> = {
  iwao: { at: [-1.45, 23.65], yaw: .38, height: 1.09, hair: 'knot', coat: '#454050', lining: '#da9133', sash: '#b7442d', skin: '#d89363',
    greeting: '«Se for subir, pisa onde a pedra está clara. Acabei de varrer a areia dali.»' },
  setsuna: { at: [2.65, 19.8], yaw: -.82, height: 1.03, hair: 'tail', coat: '#384466', lining: '#a5b6cf', sash: '#384966', skin: '#ebc7b1',
    greeting: '«A sombra já passou do risco. Ainda dá tempo de sentar um pouco.»' },
  lara: { at: [7.55, 24.7], yaw: -1.10, height: .98, hair: 'knot', coat: '#872638', lining: '#cc6853', sash: '#deab65', skin: '#ebaa80',
    greeting: '«Consegue ouvir as vozes lá embaixo? O vento traz cada uma por uma fresta diferente.»' },
  tsumugi: { at: [-25.15, -14.75], yaw: .27, height: .92, hair: 'bob', coat: '#9f4266', lining: '#dd89a0', sash: '#6a3654', skin: '#fac5a2',
    greeting: '«Segura esta ponta? Quando a linha fica frouxa, eu acabo costurando duas histórias juntas.»' },
  raizo: { at: [-33.2, -13.85], yaw: .69, height: 1.05, hair: 'knot', coat: '#423439', lining: '#eeb52c', sash: '#da942f', skin: '#cd8350',
    greeting: '«Ouve o estalo? O metal sente a mudança do tempo antes de a gente sentir.»' },
  kyoya: { at: [-21.9, -19.15], yaw: .87, height: 1.02, hair: 'tail', coat: '#3d3348', lining: '#855778', sash: '#746052', skin: '#da9d7c',
    greeting: '«Cuidado com o que lê em voz alta. A sala do fundo devolve a última palavra.»' },
  mizuki: { at: [25.65, 13.35], yaw: -.61, height: .97, hair: 'long', coat: '#236466', lining: '#75c5ad', sash: '#d2a359', skin: '#edb285',
    greeting: '«Se o vento virar, me avisa. Quero molhar as raízes, e não a barra da sua roupa.»' },
  haruki: { at: [31.9, 14.25], yaw: -.7, height: .91, hair: 'waves', coat: '#71723d', lining: '#b3a76b', sash: '#856236', skin: '#dc9959',
    greeting: '«Devagarzinho. As penas ali estão tremendo. Acho que tem alguém tentando sair do ovo.»' },
  ranmaru: { at: [22.3, 8.1], yaw: -.6, height: 1.07, hair: 'crop', coat: '#62523b', lining: '#c85c30', sash: '#9b4833', skin: '#ca854b',
    greeting: '«Atravessei a ponte três vezes hoje. A última foi só pra ver se ela ainda rangia.»' },
  chosen: { at: [24.05, -16.75], yaw: -.28, height: .96, hair: 'waves', coat: '#504348', lining: '#e6ddc7', sash: '#aa6341', skin: '#d39172',
    greeting: '«Viu a estrada lá de cima? Parece que alguém puxou uma linha pelo deserto inteiro.»' },
}

export function nearbyResident(x: number, z: number, forwardX: number, forwardZ: number) {
  let nearest: EncounterId | null = null
  let best = Infinity
  for (const id of ENCOUNTER_IDS) {
    const [rx, rz] = residents[id].at
    const dx = rx - x, dz = rz - z
    const distance = Math.hypot(dx, dz)
    const facing = (dx * forwardX + dz * forwardZ) / Math.max(.01, distance)
    if (distance > 5.6 || (distance > 1.65 && facing < .55)) continue
    const score = distance - facing * 2
    if (score < best) { best = score; nearest = id }
  }
  return nearest
}
