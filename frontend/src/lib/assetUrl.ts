/** Resolve recursos públicos também quando o site vive num subdiretório. */
export function assetUrl(path: string): string {
  return `${import.meta.env.BASE_URL.replace(/\/?$/, '/')}${path.replace(/^\/+/, '')}`
}

export function portraitUrl(id: string): string {
  return assetUrl(`portraits/${id}.webp?v=${id === 'lara' ? 'manga-2' : 'manga-1'}`)
}
