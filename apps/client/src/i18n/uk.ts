import type { ItemId } from '@duck/shared'
import type { Side } from '../room/sides'

export type Texts = {
  title: string
  items: Record<ItemId, string>
  start: { rules: string; button: string }
  look: { side: (side: Side) => string }
  rebuild: { done: string }
  reveal: {
    yours: string
    actual: string
    correct: (count: number, total: number) => string
    teamWins: string
    thiefWins: string
    again: string
  }
  tray: {
    label: string
    pickItem: string
    pickCell: string
    moveOrRemove: string
    full: string
    remove: string
    placed: (count: number, max: number) => string
  }
}

const sides: Record<Side, string> = {
  north: 'північ',
  east: 'схід',
  south: 'південь',
  west: 'захід',
}

export const uk: Texts = {
  title: 'Хто переставив качку?',
  items: {
    ball: "М'яч",
    basket: 'Кошик',
    bucket: 'Відро',
    cactus: 'Кактус',
    cake: 'Торт',
    chicken: 'Курка',
    duck: 'Качка',
    guitar: 'Гітара',
    lamp: 'Лампа',
    penguin: 'Пінгвін',
    pie: 'Пиріг',
    snowman: 'Сніговик',
    vase: 'Ваза',
    violin: 'Скрипка',
  },
  start: {
    rules: 'Запам’ятай кімнату за 15 секунд. Потім постав усе, як було.',
    button: 'Почати',
  },
  look: { side: (side) => `Твій бік: ${sides[side]}` },
  rebuild: { done: 'Готово' },
  reveal: {
    yours: 'Як вийшло',
    actual: 'Як було',
    correct: (count, total) => `Правильно ${count} з ${total}`,
    teamWins: 'Справу розкрито',
    thiefWins: 'Злодій утік',
    again: 'Ще раунд',
  },
  tray: {
    label: 'Набір предметів',
    pickItem: 'Обери предмет',
    pickCell: 'Натисни клітинку',
    moveOrRemove: 'Пересунь або прибери',
    full: 'Місць більше немає',
    remove: 'Прибрати',
    placed: (count, max) => `${count} з ${max}`,
  },
}
