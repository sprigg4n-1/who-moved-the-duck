import {
  type AvatarId,
  type ItemId,
  MAX_PLAYERS,
  type Role,
  type Side,
} from '@duck/shared'
import type { RoomProblem } from '../stores/room'

export type Texts = {
  title: string
  items: Record<ItemId, string>
  home: {
    rules: string
    create: string
    join: string
    code: string
    enter: string
  }
  profile: {
    title: string
    name: string
    avatar: string
    taken: string
    submit: string
    cancel: string
  }
  avatars: Record<AvatarId, string>
  problems: Record<RoomProblem, string>
  reconnecting: string
  toHome: string
  lobby: {
    code: string
    copyLink: string
    copied: string
    you: string
    host: string
    ready: string
    notReady: string
    offline: string
    emptySeat: string
    kick: (name: string) => string
    iAmReady: string
    iAmNotReady: string
    start: string
    needPlayers: (count: number) => string
    waitingFor: (names: string[]) => string
    waitingForHost: string
    everyoneReady: string
  }
  playerLeft: (name: string) => string
  role: { folder: string; hold: string } & Record<Role, { title: string; task: string }>
  look: { side: (side: Side) => string }
  vote: {
    title: string
    pick: string
    canChange: string
    hasVoted: string
    voted: (count: number, total: number) => string
  }
  waiting: string
  leave: string
  rebuild: {
    done: (count: number, total: number) => string
    players: string
    sides: Record<Side, string>
    isDone: string
  }
  reveal: {
    yours: string
    actual: string
    correct: (count: number, total: number) => string
    teamWins: string
    thiefWins: string
    thiefLeft: string
    votes: (count: number) => string
    skip: string
    again: string
    toLobby: string
    waitingForHost: string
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
  home: {
    rules: 'Запам’ятай кімнату за 15 секунд. Потім постав усе, як було.',
    create: 'Створити гру',
    join: 'Увійти за кодом',
    code: 'Код кімнати',
    enter: 'Увійти',
  },
  profile: {
    title: 'Хто ти?',
    name: 'Ім’я',
    avatar: 'Аватар',
    taken: 'зайнято',
    submit: 'Увійти',
    cancel: 'Скасувати',
  },
  avatars: {
    bear: 'Ведмідь',
    cat: 'Кіт',
    elephant: 'Слон',
    frog: 'Жаба',
    lion: 'Лев',
    mouse: 'Миша',
    owl: 'Сова',
    rabbit: 'Кролик',
  },
  problems: {
    'not-found': 'Такої кімнати немає. Перевір код',
    full: `Тут уже ${MAX_PLAYERS} гравців`,
    'avatar-taken': 'Цей аватар щойно зайняли. Обери інший',
    invalid: 'Не вийшло увійти. Перевір ім’я та спробуй ще раз',
    kicked: 'Ведучий прибрав тебе з кімнати',
    replaced: 'Ти зайшов у цю кімнату в іншій вкладці',
    'no-answer': 'Сервер не відповідає. Спробуй ще раз',
  },
  reconnecting: 'Відновлюємо зв’язок...',
  toHome: 'На головну',
  lobby: {
    code: 'Код',
    copyLink: 'Копіювати посилання',
    copied: 'Скопійовано',
    you: 'ти',
    host: 'ведучий',
    ready: 'на місці',
    notReady: 'ще не на місці',
    offline: 'зник зв’язок',
    emptySeat: 'вільно',
    kick: (name) => `Прибрати: ${name}`,
    iAmReady: 'Я на місці',
    iAmNotReady: 'Ще хвилинку',
    start: 'Почати гру',
    needPlayers: (count) =>
      count === 1
        ? 'Потрібен ще 1 гравець'
        : count < 5
          ? `Потрібні ще ${count} гравці`
          : `Потрібно ще ${count} гравців`,
    waitingFor: (names) => `Чекаємо: ${names.join(', ')}`,
    waitingForHost: 'Усі на місці. Чекаємо на ведучого',
    everyoneReady: 'Усі на місці',
  },
  playerLeft: (name) => `${name} більше не грає`,
  role: {
    folder: 'Таємна справа',
    hold: 'Утримуй, щоб побачити свою роль. Нікому не показуй',
    witness: {
      title: 'Ти свідок',
      task: 'Запам’ятай усе, що бачиш. Хтось у компанії бреше',
    },
    thief: { title: 'Ти злодій', task: 'Зіпсуй відновлення й не видай себе' },
  },
  vote: {
    title: 'Хто злодій?',
    pick: 'Натисни картку того, кого підозрюєш',
    canChange: 'Голос прийнято. Ще можна передумати',
    hasVoted: 'проголосовано',
    voted: (count, total) => `Голоси: ${count}/${total}`,
  },
  look: { side: (side) => `Твій бік: ${sides[side]}` },
  waiting: 'Раунд триває. Зайдеш у наступному',
  leave: 'Вийти',
  rebuild: {
    done: (count, total) => `Готово ${count}/${total}`,
    players: 'Гравці',
    sides: { north: 'Пн', east: 'Сх', south: 'Пд', west: 'Зх' },
    isDone: 'готово',
  },
  reveal: {
    yours: 'Як вийшло',
    actual: 'Як було',
    correct: (count, total) => `Правильно ${count} з ${total}`,
    teamWins: 'Справу розкрито',
    thiefWins: 'Злодій утік',
    thiefLeft: 'Злодій утік по-справжньому',
    votes: (count) => `Голосів: ${count}`,
    skip: 'Пропустити',
    again: 'Ще раунд',
    toLobby: 'У лобі',
    waitingForHost: 'Чекаємо на ведучого',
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
