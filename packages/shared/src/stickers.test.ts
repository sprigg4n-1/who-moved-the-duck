import { describe, expect, it } from 'vitest'
import type { PlayerStats } from './account.ts'
import { ACCESSORY_IDS, STICKERS, unlockedAccessories } from './stickers.ts'

const empty: PlayerStats = {
  games: 0,
  wins: 0,
  thiefGames: 0,
  thiefWins: 0,
  teamGames: 0,
  teamWins: 0,
  caught: 0,
  correct: 0,
  rounds: 0,
  soloGames: 0,
  soloBest: 0,
  soloLevels: 0,
}

describe('наліпки', () => {
  it('новачок без прикрас', () => {
    expect(unlockedAccessories(empty)).toEqual([])
  })

  it('прикраса відкривається рівно на межі', () => {
    expect(unlockedAccessories({ ...empty, games: 9 })).toEqual(['fedora'])
    expect(unlockedAccessories({ ...empty, games: 10 })).toEqual(['fedora', 'bowtie'])
    expect(unlockedAccessories({ ...empty, soloBest: 20, soloLevels: 5 })).toEqual(['scarf', 'crown'])
  })

  it('кожна прикраса має рівно одну наліпку, а наліпки - різні назви', () => {
    expect(STICKERS.map((sticker) => sticker.accessory).sort()).toEqual([...ACCESSORY_IDS].sort())
    expect(new Set(STICKERS.map((sticker) => sticker.id)).size).toBe(STICKERS.length)
  })
})
