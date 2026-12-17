import { type AvatarId, AVATAR_IDS, isFloor, type Placement, PLACES } from '@duck/shared'
import { describe, expect, it } from 'vitest'
import { findPrintCell, getPrints } from './footprints.ts'
import { isCellVisible } from './visibility.ts'

const { apartment } = PLACES
const keep = <T>(list: T[]) => list

describe('сліди', () => {
  it('у схожих звірят однакові', () => {
    expect(getPrints(['bear', 'lion', 'cat', 'mouse'])).toEqual(['big', 'big', 'small', 'small'])
  })

  it('у тих, хто лишив би слід сам, змазані', () => {
    expect(getPrints(['bear', 'lion', 'cat', 'owl'])).toEqual(['big', 'big', 'smudged', 'smudged'])
  })

  it('змазаний слід теж не вказує на одного', () => {
    expect(getPrints(['bear', 'lion', 'elephant', 'cat'])).toEqual(Array(4).fill('smudged'))
    expect(getPrints(['bear', 'lion', 'elephant', 'cat', 'mouse', 'owl'])).toEqual(
      ['big', 'big', 'big', 'smudged', 'smudged', 'smudged'],
    )
  })

  it('за будь-якого складу кожен слід лишають щонайменше двоє', () => {
    const check = (chosen: AvatarId[], rest: AvatarId[]) => {
      if (chosen.length >= 2 && chosen.length <= 6) {
        const prints = getPrints(chosen)
        for (const print of prints) {
          expect(prints.filter((other) => other === print).length).toBeGreaterThan(1)
        }
      }
      rest.forEach((avatar, i) => check([...chosen, avatar], rest.slice(i + 1)))
    }
    check([], [...AVATAR_IDS])
  })

  it('лишаються поруч зі зміною, на вільній підлозі', () => {
    const room: Placement = { cake: { col: 0, row: 1 }, ball: { col: 1, row: 1 } }
    const cell = findPrintCell(apartment, room, 'north', [{ col: 0, row: 1 }], keep)!
    expect(isFloor(apartment, cell)).toBe(true)
    expect(cell).toEqual({ col: 0, row: 0 })
  })

  it('біля шафи лишаються перед дверцятами, навіть якщо злодій з півдня', () => {
    const shelf = { col: 2, row: 0, shelf: 1 } as const
    const cell = findPrintCell(apartment, { cake: { col: 2, row: 1 } }, 'south', [shelf], keep)
    expect(cell).toEqual({ col: 1, row: 1 })
  })

  it('з півночі не видно сліду за шафою, а з півдня видно', () => {
    expect(isCellVisible(apartment, { col: 2, row: 1 }, 'south')).toBe(true)
    expect(isCellVisible(apartment, { col: 2, row: 0 }, 'north')).toBe(false)
  })
})
