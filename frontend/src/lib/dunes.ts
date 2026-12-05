
/** Altura procedural das dunas em coordenadas de mundo (x, z).
 *  Mesma fórmula usada pra deslocar a malha do terreno: o plano é rodado
 *  -90° em X, então o eixo Y do plano corresponde a -Z no mundo. */
export function duneHeight(x: number, z: number): number {
  const y = -z
  const h =
    Math.sin(x * 0.05 + y * 0.02) * Math.cos(y * 0.04) * 2.6 +
    Math.sin(x * 0.13 - y * 0.09) * 0.9 +
    Math.cos(x * 0.31 + y * 0.27) * 0.25
  // Achata o centro pra abrigar o santuário
  const t = Math.max(0, Math.min(1, (Math.hypot(x, y) - 13) / 17))
  const flatten = t * t * (3 - 2 * t)
  return h * flatten
}

export const DUNE_EXTENT = 320
export const duneSegments = (cinematic: boolean) => cinematic ? 140 : 88

/** Altura do triângulo renderizado, usada nas peças apoiadas na areia. */
export function duneSurfaceHeight(x: number, z: number, segments: number) {
  const spacing = DUNE_EXTENT / segments
  const offset = DUNE_EXTENT / 2
  const ix = (x + offset) / spacing
  const iz = (z + offset) / spacing
  const left = Math.floor(ix) * spacing - offset
  const near = Math.floor(iz) * spacing - offset
  const u = ix - Math.floor(ix)
  const v = iz - Math.floor(iz)
  const northeast = duneHeight(left + spacing, near)
  const southwest = duneHeight(left, near + spacing)
  if (u + v <= 1) return duneHeight(left, near) * (1 - u - v) + northeast * u + southwest * v
  return duneHeight(left + spacing, near + spacing) * (u + v - 1) + northeast * (1 - v) + southwest * (1 - u)
}
