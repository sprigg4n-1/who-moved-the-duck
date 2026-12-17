import { describe, expect, it } from 'vitest'
import { CELLS } from './grid.ts'
import { getSpotCells, isFloor, PLACE_IDS, PLACES, spotAt } from './places.ts'

describe.each(PLACE_IDS)('місце %s', (id) => {
  const place = PLACES[id]

  it('має 14 різних предметів', () => {
    expect(new Set(place.items).size).toBe(14)
  })

  it('меблі не накладаються одні на одних', () => {
    const cells = [...place.surfaces.flatMap((surface) => surface.cells), ...place.cabinet.cells]
    expect(new Set(cells.map(({ col, row }) => `${col}-${row}`)).size).toBe(cells.length)
  })

  it('кожна поверхня лежить на верху якоїсь деталі', () => {
    for (const { cells, height } of place.surfaces) {
      for (const cell of cells) {
        const [x, , z] = spotAt(place, cell)!
        const tops = place.solids
          .filter(({ at, size }) => Math.abs(at[0] - x) < size[0] / 2 && Math.abs(at[2] - z) < size[2] / 2)
          .map(({ at, size }) => at[1] + size[1] / 2)
        expect(Math.max(...tops)).toBeCloseTo(height)
      }
    }
  })

  it('на підлогу ставити можна, а на шафу ні', () => {
    for (const cell of CELLS.filter((floor) => isFloor(place, floor))) {
      expect(spotAt(place, cell)?.[1]).toBe(0)
    }
    expect(spotAt(place, place.cabinet.cells[0])).toBeNull()
    expect(getSpotCells(place)).toHaveLength(CELLS.length - 2 + 4)
  })
})
