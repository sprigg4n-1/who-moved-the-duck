import { describe, expect, it } from 'vitest'
import { canStart, type Player, type RoomState } from './room.ts'
import { DEFAULT_RULES } from './rules.ts'

const player = (id: string, change: Partial<Player> = {}): Player => ({
  id,
  name: id,
  avatar: 'cat',
  accessory: null,
  isReady: true,
  isOnline: true,
  ...change,
})

const room = (players: Player[], change: Partial<RoomState> = {}): RoomState => ({
  code: 'K7RM',
  phase: 'lobby',
  hostId: 'a',
  placeId: 'apartment',
  rules: DEFAULT_RULES,
  minPlayers: 4,
  players,
  ...change,
})

const three = [player('a'), player('b'), player('c')]

describe('canStart', () => {
  it('дозволяє почати, коли гравців досить і всі готові', () => {
    expect(canStart(room([...three, player('d')]))).toBe(true)
  })

  it('не дозволяє, коли бракує гравців', () => {
    expect(canStart(room(three))).toBe(false)
  })

  it('не дозволяє, коли хтось не готовий', () => {
    expect(canStart(room([...three, player('d', { isReady: false })]))).toBe(false)
  })

  it('не дозволяє, коли хтось без зв’язку', () => {
    expect(canStart(room([...three, player('d', { isOnline: false })]))).toBe(false)
  })

  it('не дозволяє почати вдруге', () => {
    expect(canStart(room([...three, player('d')], { phase: 'playing' }))).toBe(false)
  })
})
