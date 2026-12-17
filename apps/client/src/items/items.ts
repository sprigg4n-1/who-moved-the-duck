/** Набір предметів квартири. Які з них справжні, клієнт не знає. */
export const ITEM_IDS = [
  'ball',
  'basket',
  'bucket',
  'cactus',
  'cake',
  'chicken',
  'duck',
  'guitar',
  'lamp',
  'penguin',
  'pie',
  'snowman',
  'vase',
  'violin',
] as const

export type ItemId = (typeof ITEM_IDS)[number]

export const MAX_PLACED = 6
