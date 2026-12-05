import type { ConstellationId } from './constellations'

// The instrument projects selected stars from each chart onto a shared plate.
// Each fragment pairs the original star indices with the points after alignment.
export const INSCRIPTION_WIDTH = 436
export const INSCRIPTION_HEIGHT = 128

interface InscriptionFragment {
  chart: ConstellationId
  stars: readonly (readonly [index: number, x: number, y: number])[]
}

export const LYANA_FRAGMENTS: InscriptionFragment[] = [
  { chart: 'heron', stars: [[2, 23, 25], [3, 23, 66], [0, 23, 102]] },
  { chart: 'vessel', stars: [[3, 23, 102], [4, 50, 102], [5, 80, 102]] },
  { chart: 'loom', stars: [[1, 99, 25], [2, 130, 62], [3, 161, 25]] },
  { chart: 'seed', stars: [[1, 130, 62], [0, 130, 81], [2, 130, 102]] },
  { chart: 'pendulum', stars: [[4, 177, 102], [3, 208, 25], [2, 239, 102]] },
  { chart: 'crescent', stars: [[3, 189, 72], [2, 211, 72], [1, 227, 72]] },
  { chart: 'bolt', stars: [[4, 263, 102], [3, 263, 25], [2, 321, 102], [0, 321, 25]] },
  { chart: 'hammer', stars: [[0, 349, 102], [3, 381, 25], [4, 413, 102]] },
  { chart: 'chain', stars: [[1, 361, 72], [2, 381, 72], [3, 401, 72]] },
]

export const INSCRIPTION_DUST = Array.from({ length: 88 }, (_, index) => {
  const x = (index * index * 29 + index * 191 + 37) % INSCRIPTION_WIDTH
  const y = (index * index * 19 + index * 67 + 32) % INSCRIPTION_HEIGHT
  return { x, y, radius: index % 7 === 0 ? 1.2 : .55 }
})
