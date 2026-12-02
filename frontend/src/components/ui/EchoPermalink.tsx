import { useState } from 'react'
import type { LandmarkId } from '../../store/useShrineStore'

export function EchoPermalink({ id }: { id: LandmarkId }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle')
  const url = new URL(window.location.pathname, window.location.origin)
  url.searchParams.set('eco', id)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url.href)
      setStatus('copied')
    } catch {
      setStatus('manual')
    }
  }

  return <div className="echo-permalink">
    <button type="button" onClick={copyLink}>Copiar link deste eco</button>
    <span role="status">{status === 'copied' ? 'Link copiado.' : status === 'manual' ? 'Selecione o endereço para copiar.' : ''}</span>
    {status === 'manual' && <input aria-label="Endereço deste eco" value={url.href} readOnly onFocus={(e) => e.currentTarget.select()} />}
  </div>
}
