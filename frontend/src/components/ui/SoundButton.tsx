import { setSoundEnabled, useSoundEnabled } from '../../lib/audioContext'
import { setWindEnabled } from '../../lib/windAudio'
import { startTheme, stopTheme } from '../../lib/themeMusic'
import { useShrineStore } from '../../store/useShrineStore'

export function SoundButton({ compact = false }: { compact?: boolean }) {
  const soundOn = useSoundEnabled()
  const label = soundOn ? 'Desativar som' : 'Ativar som'
  function toggle() {
    const next = !soundOn
    setSoundEnabled(next)
    if (!window.AudioContext) return
    setWindEnabled(next)
    const { selectedSibling } = useShrineStore.getState()
    if (next && selectedSibling) startTheme(selectedSibling)
    else stopTheme()
  }
  return <button className={compact ? 'walk-sound' : 'tool-button sound-button'} onClick={toggle} aria-pressed={soundOn}
    aria-label={label} title={label}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" />{soundOn ? <path d="M15 8c3 2 3 6 0 8M18 5c5 4 5 10 0 14" /> : <path d="m16 9 6 6m0-6-6 6" />}</svg>
    {!compact && <span>{soundOn ? 'Som ligado' : 'Ativar som'}</span>}
  </button>
}
