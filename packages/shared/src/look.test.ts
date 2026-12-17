import { describe, expect, it } from 'vitest'
import { SHELF_CELLS } from './apartment.ts'
import { isInReach, type Side } from './look.ts'

describe('isInReach', () => {
  it('до полиць дістають спереду, а збоку - лише до своєї половини', () => {
    const columns = (side: Side) => [
      ...new Set(SHELF_CELLS.filter((cell) => isInReach(side, cell)).map(({ col }) => col)),
    ]
    expect(columns('south')).toEqual([2, 3])
    expect(columns('west')).toEqual([2])
    expect(columns('east')).toEqual([3])
    expect(columns('north')).toEqual([])
  })
})
