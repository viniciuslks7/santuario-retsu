import type { EncounterId } from '../../../data/expedition'

// Each actor leads with a different shoulder. The inclination is a resting
// pose, so a player who disables motion still sees the same body language.
interface Stance {
  twist: number
  tilt: number
  lift: number
  blinkPeriod: number
}

export const stances: Record<EncounterId, Stance> = {
  iwao:    { twist:  .104, tilt: -.056, lift: .104, blinkPeriod: 4.7 },
  setsuna: { twist: -.076, tilt:  .016, lift: .119, blinkPeriod: 5.6 },
  lara:    { twist:  .188, tilt: -.128, lift: .066, blinkPeriod: 4.1 },
  tsumugi: { twist:  .032, tilt:  .087, lift: .068, blinkPeriod: 3.8 },
  raizo:   { twist:  .143, tilt: -.034, lift: .073, blinkPeriod: 5.8 },
  kyoya:   { twist:  .186, tilt: -.078, lift: .126, blinkPeriod: 5.3 },
  mizuki:  { twist: -.124, tilt:  .067, lift: .084, blinkPeriod: 4.3 },
  haruki:  { twist:  .103, tilt:  .126, lift: .202, blinkPeriod: 3.4 },
  ranmaru: { twist:  .146, tilt: -.065, lift: .079, blinkPeriod: 4.6 },
  chosen:  { twist:  .166, tilt: -.088, lift: .226, blinkPeriod: 5.1 },
}
