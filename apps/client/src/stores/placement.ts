import { type Cell, isSameCell, type ItemId, MAX_PLACED, type Placement } from '@duck/shared'
import { create } from 'zustand'
import { spotAt } from '../room/surfaces'

type PlacementStore = {
  placed: Placement
  selected: ItemId | null
  /** Обирає предмет у наборі або в кімнаті. Повторний натиск знімає вибір. */
  select: (id: ItemId) => void
  /** Ставить обраний предмет у клітинку, якщо вона вільна. */
  place: (cell: Cell) => void
  /** Прибирає обраний предмет із кімнати. */
  remove: () => void
  /** Порожня кімната для нового раунду. */
  reset: () => void
}

/** Чи можна поставити предмет: клітинка вільна і там є на чому стояти. */
export function canPlace(placed: Placement, cell: Cell): boolean {
  return spotAt(cell) !== null && !Object.values(placed).some((taken) => isSameCell(taken, cell))
}

export function isFull(placed: Placement): boolean {
  return Object.keys(placed).length >= MAX_PLACED
}

export const usePlacement = create<PlacementStore>()((set) => ({
  placed: {},
  selected: null,

  reset: () => set({ placed: {}, selected: null }),

  select: (id) =>
    set(({ placed, selected }) => {
      if (selected === id) return { selected: null }
      if (!placed[id] && isFull(placed)) return {}
      return { selected: id }
    }),

  place: (cell) =>
    set(({ placed, selected }) => {
      if (!selected || !canPlace(placed, cell)) return {}
      return { placed: { ...placed, [selected]: cell }, selected: null }
    }),

  remove: () =>
    set(({ placed, selected }) => {
      if (!selected) return {}
      const { [selected]: _removed, ...rest } = placed
      return { placed: rest, selected: null }
    }),
}))
