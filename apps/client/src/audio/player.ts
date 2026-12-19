import { useSettings } from '../stores/settings'
import { type SoundName, SOUNDS } from './sounds'

/** Сила звуку, коли повзунок на 100%. Запас потрібен, щоб гучні звуки не хрипіли. */
const MAX_GAIN = 0.8

let speaker: { context: AudioContext; output: GainNode } | undefined

/** Браузер дозволяє звук лише після натиску, а на iPhone може знову його приспати. */
function wakeUp() {
  if (!speaker) {
    const context = new AudioContext()
    const output = context.createGain()
    output.connect(context.destination)
    speaker = { context, output }
  }
  if (speaker.context.state !== 'running') void speaker.context.resume()
}

export function listenForFirstTap() {
  for (const event of ['pointerup', 'keydown']) addEventListener(event, wakeUp, { capture: true })
}

/** Поки звук заборонено, нічого не відкладаємо: запізнілий звук лише заплутає. */
export function play(name: SoundName) {
  const { volume, isMuted } = useSettings.getState()
  if (isMuted || volume === 0 || speaker?.context.state !== 'running') return
  // Квадрат, бо вухо чує гучність нерівномірно: так повзунок відчувається плавним.
  speaker.output.gain.value = MAX_GAIN * (volume / 100) ** 2
  SOUNDS[name](speaker)
}
