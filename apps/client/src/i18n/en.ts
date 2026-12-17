import type { Texts } from './uk'

export const en: Texts = {
  title: 'Who Moved the Duck?',
  items: {
    ball: 'Ball',
    basket: 'Basket',
    bucket: 'Bucket',
    cactus: 'Cactus',
    cake: 'Cake',
    chicken: 'Chicken',
    duck: 'Duck',
    guitar: 'Guitar',
    lamp: 'Lamp',
    penguin: 'Penguin',
    pie: 'Pie',
    snowman: 'Snowman',
    vase: 'Vase',
    violin: 'Violin',
  },
  tray: {
    label: 'Items',
    pickItem: 'Pick an item',
    pickCell: 'Tap a cell',
    moveOrRemove: 'Move or remove it',
    full: 'No room for more',
    remove: 'Remove',
    placed: (count, max) => `${count} of ${max}`,
  },
}
