/** Усі звуки складені з простих хвиль і шуму: файлів завантажувати не треба. */
type Out = { context: BaseAudioContext; output: AudioNode }

/** Найтихіше, до чого згасає звук: до нуля експонента дійти не може. */
const SILENCE = 0.0001

type Tone = {
  from: number
  /** Частота наприкінці, якщо тон пливе. */
  to?: number
  wave?: OscillatorType
  at?: number
  length: number
  volume: number
}

function fade({ context, output }: Out, start: number, length: number, volume: number): GainNode {
  const gain = context.createGain()
  gain.gain.setValueAtTime(SILENCE, start)
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + length)
  gain.connect(output)
  return gain
}

function tone(out: Out, { from, to = from, wave = 'sine', at = 0, length, volume }: Tone) {
  const start = out.context.currentTime + at
  const oscillator = out.context.createOscillator()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(from, start)
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length)
  oscillator.connect(fade(out, start, length, volume))
  oscillator.start(start)
  oscillator.stop(start + length)
}

type Noise = { around: number; at?: number; length: number; volume: number }

/** Короткий шум навколо частоти around: що вища, то дзвінкіше клацання. */
function noise(out: Out, { around, at = 0, length, volume }: Noise) {
  const { context } = out
  const start = context.currentTime + at
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * length), context.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const source = context.createBufferSource()
  source.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = around
  source.connect(filter).connect(fade(out, start, length, volume))
  source.start(start)
}

const DRUM_HITS = 24
const DRUM_GAP = 0.05

/** Телефонні динаміки майже не грають нижче 200 Гц, тому зовсім низьких тонів тут немає. */
export const SOUNDS = {
  camera: (out: Out) => {
    noise(out, { around: 3500, length: 0.04, volume: 0.9 })
    noise(out, { around: 2200, at: 0.08, length: 0.06, volume: 0.9 })
  },
  lightOff: (out: Out) => {
    noise(out, { around: 1500, length: 0.04, volume: 1 })
    tone(out, { from: 420, to: 90, length: 0.6, volume: 0.6 })
  },
  lightOn: (out: Out) => {
    noise(out, { around: 2600, length: 0.04, volume: 1 })
    tone(out, { from: 330, to: 440, length: 0.25, volume: 0.2 })
  },
  place: (out: Out) => {
    tone(out, { from: 320, to: 140, length: 0.14, volume: 0.7 })
    noise(out, { around: 500, length: 0.05, volume: 0.5 })
  },
  tick: (out: Out) => {
    tone(out, { from: 1700, to: 1300, wave: 'triangle', length: 0.05, volume: 0.35 })
  },
  correct: (out: Out) => {
    tone(out, { from: 880, length: 0.35, volume: 0.35 })
    tone(out, { from: 1319, at: 0.09, length: 0.5, volume: 0.35 })
  },
  wrong: (out: Out) => {
    tone(out, { from: 233, to: 220, wave: 'triangle', length: 0.22, volume: 0.6 })
    tone(out, { from: 196, to: 139, wave: 'triangle', at: 0.2, length: 0.55, volume: 0.6 })
  },
  drumroll: (out: Out) => {
    for (let i = 0; i < DRUM_HITS; i++) {
      const volume = 0.25 + (0.6 * i) / DRUM_HITS
      const at = i * DRUM_GAP
      noise(out, { around: 900, at, length: 0.07, volume })
      tone(out, { from: 260, to: 150, at, length: 0.06, volume: volume * 0.5 })
    }
  },
  teamWins: (out: Out) => {
    for (const [i, from] of [523, 659, 784, 1047].entries()) {
      const length = i === 3 ? 0.9 : 0.25
      tone(out, { from, wave: 'triangle', at: i * 0.13, length, volume: 0.5 })
    }
  },
  thiefWins: (out: Out) => {
    for (const [i, from] of [330, 311, 294, 277].entries()) {
      const length = i === 3 ? 1 : 0.28
      tone(out, { from, wave: 'triangle', at: i * 0.24, length, volume: 0.6 })
    }
  },
} satisfies Record<string, (out: Out) => void>

export type SoundName = keyof typeof SOUNDS
