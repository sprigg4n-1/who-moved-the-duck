import type { PlayerStats } from './account.ts'

/** Прикраси на звіра. Лише для краси: на гру й сліди не впливають. */
export const ACCESSORY_IDS = ['fedora', 'bowtie', 'eyepatch', 'tophat', 'monocle', 'glasses', 'scarf', 'crown'] as const
export type AccessoryId = (typeof ACCESSORY_IDS)[number]

/** Наліпка-досягнення: потрібне число в статистиці й прикраса, яку вона відкриває. */
export type Sticker = { id: string; stat: keyof PlayerStats; goal: number; accessory: AccessoryId }

export const STICKERS = [
  { id: 'firstCase', stat: 'games', goal: 1, accessory: 'fedora' },
  { id: 'regular', stat: 'games', goal: 10, accessory: 'bowtie' },
  { id: 'quietThief', stat: 'thiefWins', goal: 1, accessory: 'eyepatch' },
  { id: 'masterOfDisguise', stat: 'thiefWins', goal: 5, accessory: 'tophat' },
  { id: 'gotYou', stat: 'caught', goal: 3, accessory: 'monocle' },
  { id: 'sharpEye', stat: 'correct', goal: 50, accessory: 'glasses' },
  { id: 'loneWolf', stat: 'soloLevels', goal: 5, accessory: 'scarf' },
  { id: 'recordHolder', stat: 'soloBest', goal: 20, accessory: 'crown' },
] as const satisfies readonly Sticker[]

export type StickerId = (typeof STICKERS)[number]['id']

export const hasSticker = (stats: PlayerStats, sticker: Sticker): boolean => stats[sticker.stat] >= sticker.goal

/** Які прикраси вже відкриті. Статистика лише росте, тож відкрите не зникає. */
export function unlockedAccessories(stats: PlayerStats): AccessoryId[] {
  return STICKERS.filter((sticker) => hasSticker(stats, sticker)).map((sticker) => sticker.accessory)
}
