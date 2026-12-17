import type { Placement } from '@duck/shared'

// ТИМЧАСОВО: сервера ще немає. На задачі 6 цей файл переїжджає в apps/server,
// бо з клієнта правильну відповідь легко підглянути.
const APARTMENT: Placement[] = [
  {
    duck: { col: 5, row: 1 },
    cake: { col: 4, row: 0 },
    snowman: { col: 4, row: 3 },
    cactus: { col: 1, row: 0 },
    bucket: { col: 3, row: 2 },
    guitar: { col: 0, row: 1 },
  },
  {
    duck: { col: 4, row: 2 },
    cake: { col: 0, row: 2 },
    snowman: { col: 4, row: 0 },
    cactus: { col: 1, row: 2 },
    bucket: { col: 2, row: 3 },
    guitar: { col: 2, row: 1 },
  },
  {
    duck: { col: 0, row: 1 },
    cake: { col: 1, row: 0 },
    snowman: { col: 3, row: 2 },
    cactus: { col: 5, row: 3 },
    bucket: { col: 3, row: 3 },
    guitar: { col: 2, row: 2 },
  },
]

export function pickArrangement(previous: Placement | null): Placement {
  const others = APARTMENT.filter((arrangement) => arrangement !== previous)
  return others[Math.floor(Math.random() * others.length)]
}
