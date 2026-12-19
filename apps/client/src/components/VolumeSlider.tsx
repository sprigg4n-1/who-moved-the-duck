import { useEffect, useRef } from 'react'
import { play } from '../audio/player'
import { texts } from '../i18n'
import { useSettings } from '../stores/settings'
import { SoundIcon } from './SoundIcon'

/** Повзунок гучності. Коли його відпускають, грає приклад. */
export function VolumeSlider() {
  const volume = useSettings((state) => state.volume)
  const isMuted = useSettings((state) => state.isMuted)
  const change = useSettings((state) => state.change)
  const input = useRef<HTMLInputElement>(null)

  // Подія change браузера - це «відпустили». У React onChange спрацьовує на кожен рух.
  useEffect(() => {
    const element = input.current
    const playExample = () => play('correct')
    element?.addEventListener('change', playExample)
    return () => element?.removeEventListener('change', playExample)
  }, [])

  return (
    <label className="flex min-h-12 items-center gap-3 text-lg font-bold">
      <SoundIcon isSilent={isMuted || volume === 0} />
      <span className="sr-only">{texts.sound.volume}</span>
      <input
        ref={input}
        type="range"
        min={0}
        max={100}
        step={5}
        value={volume}
        onChange={(event) => change({ volume: Number(event.target.value), isMuted: false })}
        className="h-12 min-w-0 flex-1 cursor-pointer accent-thread"
      />
      <span className="w-14 text-right tabular-nums">{volume}%</span>
    </label>
  )
}
