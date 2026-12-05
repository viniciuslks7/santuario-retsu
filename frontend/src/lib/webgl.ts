let available: boolean | undefined

export function supportsScene() {
  if (available !== undefined) return available
  try {
    const context = document.createElement('canvas').getContext('webgl2')
    context?.getExtension('WEBGL_lose_context')?.loseContext()
    available = Boolean(context)
  } catch {
    available = false
  }
  return available
}
