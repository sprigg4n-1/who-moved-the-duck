import type { ItemId } from '../items/items'

export type Texts = {
  title: string
  items: Record<ItemId, string>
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
