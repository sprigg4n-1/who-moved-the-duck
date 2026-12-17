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
  start: {
    rules: 'Memorise the room in 15 seconds. Then put everything back.',
    button: 'Start',
  },
  look: { side: (side) => `Your side: ${side}` },
  rebuild: { done: 'Done' },
  reveal: {
    yours: 'Your version',
    actual: 'What it was',
    correct: (count, total) => `${count} of ${total} correct`,
    teamWins: 'Case solved',
    thiefWins: 'The thief got away',
    again: 'Play again',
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
