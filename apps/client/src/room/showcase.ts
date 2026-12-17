import type { Placement, PlaceId } from '@duck/shared'

/** Вигадані розстановки для краси: головна й мапа. З раундами вони не пов'язані. */
export const SHOWCASE: Record<PlaceId, Placement> = {
  apartment: {
    duck: { col: 0, row: 1 },
    cake: { col: 3, row: 2 },
    cactus: { col: 5, row: 0 },
    guitar: { col: 1, row: 0 },
    snowman: { col: 1, row: 3 },
    ball: { col: 5, row: 3 },
  },
  cafe: {
    lobster: { col: 2, row: 2 },
    teapot: { col: 4, row: 2 },
    hat: { col: 0, row: 3 },
    umbrella: { col: 0, row: 1 },
    watermelon: { col: 4, row: 3 },
    radio: { col: 5, row: 0, shelf: 1 },
  },
  museum: {
    crown: { col: 4, row: 1 },
    mask: { col: 1, row: 0, shelf: 1 },
    globe: { col: 2, row: 0, shelf: 0 },
    cat: { col: 1, row: 2 },
    dog: { col: 4, row: 3 },
    mop: { col: 0, row: 3 },
  },
}
