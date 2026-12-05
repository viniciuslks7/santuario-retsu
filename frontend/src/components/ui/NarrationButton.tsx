import { useEffect, useRef, useState } from 'react'

function localPortugueseVoice() {
  if (typeof window.SpeechSynthesisUtterance !== 'function' || !window.speechSynthesis) return undefined
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.localService && /^pt(?:$|-)/i.test(voice.lang))
  return voices.find((voice) => /^pt-br$/i.test(voice.lang) && voice.default)
    ?? voices.find((voice) => /^pt-br$/i.test(voice.lang))
    ?? voices[0]
}

export function NarrationButton({ text, pace = .93, pitch = 1 }: { text: string; pace?: number; pitch?: number }) {
  const [voice, setVoice] = useState(localPortugueseVoice)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const active = useRef<SpeechSynthesisUtterance>(null)
  const speech = window.speechSynthesis

  useEffect(() => {
    if (!speech) return
    const voicesReady = () => setVoice(localPortugueseVoice())
    speech.addEventListener('voiceschanged', voicesReady)
    return () => speech.removeEventListener('voiceschanged', voicesReady)
  }, [speech])

  useEffect(() => {
    if (!speech) return
    function cancel() {
      if (!active.current) return
      active.current = null
      speech.cancel()
    }
    function visibility() {
      if (document.hidden) {
        cancel()
        setPlaying(false)
      }
    }
    document.addEventListener('visibilitychange', visibility)
    return () => { document.removeEventListener('visibilitychange', visibility); cancel() }
  }, [speech, text])

  if (!voice || !speech) return null

  function speak() {
    if (!voice) return
    if (active.current) {
      active.current = null
      speech.cancel()
      setPlaying(false)
      return
    }
    setFailed(false)
    const phrase = new SpeechSynthesisUtterance(text)
    phrase.voice = voice
    phrase.lang = voice.lang
    phrase.rate = pace
    phrase.pitch = pitch
    phrase.volume = .92
    function finish(error: boolean) {
      if (active.current !== phrase) return
      active.current = null
      setPlaying(false)
      if (error) setFailed(true)
    }
    phrase.onend = () => finish(false)
    phrase.onerror = () => finish(true)
    active.current = phrase
    setPlaying(true)
    try { speech.speak(phrase) } catch { finish(true) }
  }

  return <span className="quest-narration">
    <button type="button" aria-pressed={playing} onClick={speak}>{playing ? 'Parar leitura' : 'Ouvir a cena'}</button>
    {failed && <span role="status">A voz do navegador ficou indisponível.</span>}
  </span>
}
