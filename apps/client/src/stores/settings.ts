import { create } from 'zustand'
import { loadSettings, saveSettings } from '../net/memory'

export const CAMERA_SPEEDS = ['slow', 'normal', 'fast'] as const
export const QUALITIES = ['high', 'low'] as const
export const MOTIONS = ['system', 'less', 'more'] as const
/** board - коркова дошка детектива, papercut - паперова аплікація, noir - чорно-білий комікс. */
export const LOOKS = ['board', 'papercut', 'noir'] as const

export type CameraSpeed = (typeof CAMERA_SPEEDS)[number]
export type Quality = (typeof QUALITIES)[number]
/** system - як у системі, less - менше руху, more - увесь рух. */
export type Motion = (typeof MOTIONS)[number]
export type Look = (typeof LOOKS)[number]

export type Settings = {
  /** Від 0 (тиша) до 100. */
  volume: number
  isMuted: boolean
  cameraSpeed: CameraSpeed
  quality: Quality
  motion: Motion
  look: Look
}

export const DEFAULT_SETTINGS: Settings = {
  volume: 80,
  isMuted: false,
  cameraSpeed: 'normal',
  quality: 'high',
  motion: 'system',
  look: 'board',
}

/** У скільки разів швидше за звичайне крутиться камера. */
export const CAMERA_SPEED: Record<CameraSpeed, number> = { slow: 0.5, normal: 1, fast: 1.8 }

type SettingsStore = Settings & { change: (changes: Partial<Settings>) => void }

/** CSS дивиться на цей атрибут, щоб знати, чи гратимуть анімації. */
const showMotion = (motion: Motion) => {
  document.documentElement.dataset.motion = motion
}

/** CSS бере кольори, шрифти й вигляд аркушів зі стилю на цьому атрибуті. */
const showLook = (look: Look) => {
  document.documentElement.dataset.look = look
}

const saved = loadSettings(DEFAULT_SETTINGS)
if (!LOOKS.includes(saved.look)) saved.look = DEFAULT_SETTINGS.look
showMotion(saved.motion)
showLook(saved.look)

/** Налаштування гравця. Діють одразу й зберігаються в браузері. */
export const useSettings = create<SettingsStore>()((set, get) => ({
  ...saved,
  change: (changes) => {
    set(changes)
    const { change: _, ...settings } = get()
    saveSettings(settings)
    showMotion(settings.motion)
    showLook(settings.look)
  },
}))
