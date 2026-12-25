import {
  type AccessoryId,
  type AvatarId,
  type FeedbackError,
  type FeedbackKind,
  type ItemId,
  type LeaderboardPeriod,
  type Outcome,
  MAX_PLAYERS,
  NAME_MAX,
  NAME_MIN,
  PASSWORD_MIN,
  type PlaceChoice,
  type Print,
  type Role,
  type CheckKind,
  type RuleId,
  type Side,
  type StickerId,
} from '@duck/shared'
import type { SupportMethod } from '../support'
import type { AccountProblem } from '../stores/account'
import type { RoomProblem } from '../stores/room'
import type { CameraSpeed, Look, Motion, Quality } from '../stores/settings'

export type Texts = {
  title: string
  items: Record<ItemId, string>
  places: Record<PlaceChoice, string>
  home: {
    tagline: string
    play: string
    choose: string
    friends: string
    friendsNote: string
    solo: string
    soloNote: string
    soloBest: (score: number) => string
    soloStart: string
    back: string
    rules: string
    create: string
    join: string
    code: string
    enter: string
  }
  rules: {
    title: string
    look: (seconds: number) => string
    thief: string
    rebuild: string
    vote: (correct: number, total: number) => string
    detective: string
    solo: string
    close: string
  }
  profile: {
    title: string
    name: string
    avatar: string
    taken: string
    submit: string
    cancel: string
  }
  account: {
    signIn: string
    /** Вкладки вікна. */
    modes: Record<'login' | 'register', string>
    title: string
    name: string
    password: string
    showPassword: string
    hidePassword: string
    nameHint: string
    privacyNote: string
    passwordHint: string
    submit: Record<'login' | 'register', string>
    signedIn: (name: string) => string
    perks: string
    soloBest: (score: number) => string
    openCases: string
    logout: string
    remove: string
    removeTitle: string
    removeNote: string
    removeConfirm: string
    cancel: string
    close: string
    problems: Record<AccountProblem, string>
  }
  cases: {
    title: string
    loading: string
    empty: string
    close: string
    friends: string
    solo: string
    stats: Record<'games' | 'thief' | 'team' | 'caught' | 'accuracy' | 'soloBest', string>
    ofGames: (count: number) => string
    wins: (count: number) => string
    accuracyNote: string
    roles: Record<Role, string>
    outcomes: Record<Outcome, string>
    correct: (correct: number, toWin: number) => string
    caught: (round: number) => string
    notCaught: string
    players: (count: number) => string
    score: (score: number) => string
    levels: (passed: number, levels: number) => string
  }
  /** Сторінка «Приватність» за адресою /privacy. */
  support: {
    open: string
    /** Підпис круглої кнопки на ширшому екрані. */
    short: string
    title: string
    note: string[]
    methods: Record<SupportMethod, string>
    safe: string
    close: string
  }
  feedback: {
    open: string
    link: string
    title: string
    kind: string
    kinds: Record<FeedbackKind, string>
    text: string
    placeholder: Record<FeedbackKind, string>
    contact: string
    contactHint: string
    send: string
    cancel: string
    thanks: string
    thanksNote: string
    close: string
    problems: Record<FeedbackError | 'no-answer', string>
  }
  privacy: {
    link: string
    title: string
    updated: string
    sections: { heading: string; body: string[] }[]
    contact: string
    back: string
  }
  /** Наліпки-досягнення й прикраси, які вони відкривають. */
  stickers: {
    title: string
    names: Record<StickerId, string>
    goals: Record<StickerId, (goal: number) => string>
    progress: (have: number, goal: number) => string
    unlocks: (accessory: string) => string
    wear: string
    wearing: string
    takeOff: string
    accessories: Record<AccessoryId, string>
    pick: string
    none: string
    earned: string
    later: string
  }
  /** Таблиця рекордів гри самому. */
  records: {
    open: string
    title: string
    period: string
    periods: Record<LeaderboardPeriod, string>
    loading: string
    empty: string
    guest: string
    you: string
    points: (score: number) => string
    close: string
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
    place: string
    kick: (name: string) => string
    iAmReady: string
    iAmNotReady: string
    start: string
    needPlayers: (count: number) => string
    waitingFor: (names: string[]) => string
    waitingForHost: string
    everyoneReady: string
  }
  /** Мапа: де сталася крадіжка. */
  map: {
    title: string
    levels: Record<PlaceChoice, string>
    notes: Record<PlaceChoice, string>
    change: string
    choose: string
    back: string
  }
  /** Правила, які ведучий змінює в лобі. */
  roomRules: {
    label: string
    usual: string
    title: string
    hint: string
    names: Record<RuleId, string>
    /** Напис на кнопці варіанта. */
    values: Record<RuleId, (value: number) => string>
    /** Змінене правило в рядку лобі. */
    short: Record<RuleId, (value: number) => string>
    reset: string
    done: string
  }
  playerLeft: (name: string) => string
  role: { stamp: string; folder: string; hold: string } & Record<Role, { title: string; task: string }>
  chat: {
    title: string
    unread: (count: number) => string
    close: string
    placeholder: string
    send: string
    closed: string
    empty: string
    people: string
    back: string
    muteHint: string
    hide: string
    show: string
  }
  detective: {
    badge: string
    you: string
    lookNote: string
    againNote: string
    side: (side: Side) => string
    rebuildNote: string
    cardsLeft: (count: number) => string
    cardsTitle: string
    onlyYou: string
    cards: Record<CheckKind, string>
    hints: Record<CheckKind, string>
    choose: string
    pick: (count: number) => string
    open: string
    back: string
    close: string
    round: (round: number) => string
    touched: (item: string) => string
    untouched: (item: string) => string
    inRoom: (item: string) => string
    notInRoom: (item: string) => string
    revealed: (lines: string) => string
  }
  prints: Record<Print, string> & {
    /** Підпис значка сліду біля імені. */
    wouldLeave: (print: string) => string
    legend: string
  }
  look: {
    side: (side: Side) => string
    wardrobe: string
    changed: string
    footprint: (print: string) => string
  }
  dark: {
    title: string
    /** Що бачить решта, поки злодій у кімнаті. */
    hush: string
    wait: string
    pickTrick: string
    /** До яких полиць шафи дістає злодій зі свого боку. */
    shelves: Record<'all' | 'some' | 'none', string>
    pickCell: string
    take: (item: string) => string
    changed: string
    cancel: string
    finish: string
    changeNothing: string
    leavePrint: string
    pickPrintCell: string
    back: string
    bluff: string
    bluffReady: string
  }
  vote: {
    title: string
    pick: string
    canChange: string
    hasVoted: string
    voted: (count: number, total: number) => string
    needed: (round: number, rounds: number, votes: number) => string
  }
  break: { title: string; round: (round: number, rounds: number) => string; note: string }
  sound: { volume: string }
  settings: {
    title: string
    sound: string
    mute: string
    language: string
    camera: string
    cameraSpeeds: Record<CameraSpeed, string>
    quality: string
    qualities: Record<Quality, string>
    motion: string
    motions: Record<Motion, string>
    look: string
    looks: Record<Look, string>
    done: string
  }
  menu: {
    title: string
    notPaused: string
    paused: string
    resume: string
    leave: string
    leaveQuestion: string
    leaveWarning: string
    stay: string
  }
  waiting: string
  leave: string
  interlude: Record<'dark' | 'rebuild' | 'vote', { title: string; note: string }> & { soloDark: string }
  solo: {
    level: (level: number) => string
    lives: (lives: number, total: number) => string
    score: (score: number) => string
    done: string
    passed: string
    failed: string
    over: string
    next: string
    again: string
    best: (score: number) => string
    newRecord: string
    loading: string
    lost: string
    restart: string
    leaveWarning: string
  }
  rebuild: {
    handNote: string
    done: (count: number, total: number) => string
    players: string
    sides: Record<Side, string>
    isDone: string
  }
  reveal: {
    yours: string
    actual: string
    correct: (count: number, total: number) => string
    total: (count: number, total: number) => string
    totalOf: (count: number, total: number, needed: number) => string
    round: (round: number) => string
    score: (round: number, count: number, total: number) => string
    teamWins: string
    roomsRestored: string
    thiefWins: string
    thiefLeft: string
    taken: (item: string) => string
    moved: (item: string) => string
    hidden: (item: string) => string
    shelved: (item: string) => string
    added: (item: string) => string
    swapped: (a: string, b: string) => string
    framed: string
    untouched: string
    bluffed: string
    votes: (count: number) => string
    thief: string
    skip: string
    again: string
    toLobby: string
    waitingForHost: string
  }
  tray: {
    label: string
    pickItem: string
    pickItemAfterDark: string
    pickCell: string
    pickOpenCell: string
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
    book: 'Книга',
    broom: 'Мітла',
    bucket: 'Відро',
    cactus: 'Кактус',
    cake: 'Торт',
    cane: 'Тростина',
    cat: 'Кіт',
    chicken: 'Курка',
    crab: 'Краб',
    crown: 'Корона',
    cup: 'Чашка',
    dog: 'Собака',
    duck: 'Качка',
    flashlight: 'Ліхтарик',
    globe: 'Глобус',
    guitar: 'Гітара',
    hat: 'Капелюх',
    helmet: 'Шолом',
    lamp: 'Лампа',
    lobster: 'Омар',
    mask: 'Маска',
    melon: 'Диня',
    mirror: 'Дзеркало',
    mop: 'Швабра',
    penguin: 'Пінгвін',
    phone: 'Телефон',
    pie: 'Пиріг',
    pizza: 'Піца',
    radio: 'Радіо',
    sandwich: 'Бутерброд',
    snowman: 'Сніговик',
    suitcase: 'Валіза',
    teapot: 'Чайник',
    umbrella: 'Парасоля',
    vase: 'Ваза',
    violin: 'Скрипка',
    watermelon: 'Кавун',
  },
  places: { apartment: 'Квартира', cafe: 'Кафе', museum: 'Музей', random: 'Випадкове' },
  home: {
    tagline: 'справа для 4–6 детективів',
    play: 'Грати',
    choose: 'Як граємо?',
    friends: 'З друзями',
    friendsNote: '4–6 гравців',
    solo: 'Самому',
    soloNote: 'проти злодія-бота',
    soloBest: (score) => `рекорд: ${score}`,
    soloStart: 'Почати',
    back: 'Назад',
    rules: 'Запам’ятай кімнату за 15 секунд. Потім постав усе, як було.',
    create: 'Створити гру',
    join: 'Увійти за кодом',
    code: 'Код кімнати',
    enter: 'Увійти',
  },
  rules: {
    title: 'Як грати',
    look: (seconds) =>
      `Запам’ятай кімнату за ${seconds} секунд. Ти бачиш її лише зі свого боку. Якщо є шафа, зазирни й у неї: там теж може щось стояти.`,
    thief: 'Один із вас злодій. Коли гасне світло, він може щось змінити й лишити слід. Такий самий слід є ще в когось.',
    rebuild: 'Разом поставте все, як було спочатку. Колір під предметом показує, хто його рухав.',
    vote: (correct, total) =>
      `Проголосуйте, хто злодій. Є 3 раунди. Щоб виграти, викрийте його або поставте правильно ${correct} предметів із ${total}.`,
    detective: 'Від 5 гравців є детектив, і всі знають, хто це. Кімнати він не бачить і предметів не ставить: розпитує свідків і має дві картки на всю гру.',
    solo: 'Можна грати й самому проти злодія-бота. Кімнату видно з усіх боків. Помилка коштує серце, а кожен рівень складніший.',
    close: 'Зрозуміло',
  },
  profile: {
    title: 'Хто ти?',
    name: 'Ім’я',
    avatar: 'Аватар',
    taken: 'зайнято',
    submit: 'Увійти',
    cancel: 'Скасувати',
  },
  account: {
    signIn: 'Увійти',
    modes: { login: 'Вхід', register: 'Реєстрація' },
    title: 'Акаунт',
    name: 'Нікнейм',
    password: 'Пароль',
    showPassword: 'Показати пароль',
    hidePassword: 'Сховати пароль',
    nameHint: `${NAME_MIN}–${NAME_MAX} символів: літери, цифри, _ і -`,
    privacyNote: 'Нік, аватар і рекорд побачать інші гравці. Що ще ми зберігаємо:',
    passwordHint: `Щонайменше ${PASSWORD_MIN} символів. Відновити забутий пароль не можна, тож запиши його`,
    submit: { login: 'Увійти', register: 'Створити акаунт' },
    signedIn: (name) => `Ти в акаунті ${name}`,
    perks: 'Ім’я, аватар і твої ігри зберігаються в акаунті. Скоро з’являться таблиця рекордів і стікери',
    soloBest: (score) => `Рекорд у грі самому: ${score}`,
    openCases: 'Мої справи',
    logout: 'Вийти',
    remove: 'Видалити акаунт',
    removeTitle: 'Видалити акаунт?',
    removeNote: 'Акаунт зникне назавжди. Щоб підтвердити, введи пароль',
    removeConfirm: 'Видалити назавжди',
    cancel: 'Скасувати',
    close: 'Закрити',
    problems: {
      invalid: 'Перевір нікнейм і пароль: вони не підходять під правила',
      rude: 'Такий нікнейм не підходить: його побачать усі в таблиці рекордів',
      taken: 'Такий нікнейм уже зайнято',
      wrong: 'Нікнейм або пароль не підходять',
      limited: 'Забагато спроб. Спробуй за хвилину',
      unavailable: 'Акаунти зараз недоступні. Грати можна й без них',
      'no-answer': 'Сервер не відповідає. Спробуй ще раз',
    },
  },
  cases: {
    title: 'Мої справи',
    loading: 'Відкриваю теку…',
    empty: 'Справ поки немає. Зіграй, увійшовши в акаунт, і гра з’явиться тут',
    close: 'Закрити',
    friends: 'З друзями',
    solo: 'Самому',
    stats: {
      games: 'Ігор з друзями',
      thief: 'Перемог злодієм',
      team: 'Перемог свідком',
      caught: 'Злодія викрито',
      accuracy: 'Точність',
      soloBest: 'Рекорд соло',
    },
    ofGames: (count) => `ігор: ${count}`,
    wins: (count) => `перемог: ${count}`,
    accuracyNote: 'предметів на своїх місцях',
    roles: { witness: 'Свідок', detective: 'Детектив', thief: 'Злодій' },
    outcomes: { win: 'Перемога', loss: 'Поразка', none: 'Без переможця' },
    correct: (correct, toWin) => `предметів: ${correct} з ${toWin}`,
    caught: (round) => `злодія викрито в ${round}-му раунді`,
    notCaught: 'злодія не викрито',
    players: (count) => `гравців: ${count}`,
    score: (score) => `рахунок: ${score}`,
    levels: (passed, levels) => `пройдено рівнів: ${passed} з ${levels}`,
  },
  support: {
    short: 'Підтримати',
    open: '☕ Підтримати гру',
    title: 'Підтримати гру',
    note: [
      'Гра безкоштовна, без реклами й без платних функцій. Її робить одна людина.',
      'Донат допомагає платити за сервер і додавати нові кімнати, предмети й режими. Будь-яка сума - величезне дякую!',
    ],
    methods: { monobank: 'Через monobank', kofi: 'Через Ko-fi (картка чи PayPal)' },
    safe: 'Оплата відбувається на сайті сервісу. Гра не бачить ні картки, ні суми.',
    close: 'Закрити',
  },
  feedback: {
    open: 'Відгук або баг',
    link: 'Знайшов баг? Напиши нам',
    title: 'Відгук',
    kind: 'Про що',
    kinds: { bug: 'Баг', idea: 'Ідея', other: 'Інше' },
    text: 'Що сталося',
    placeholder: {
      bug: 'Що ти робив і що пішло не так? Наприклад: на телефоні не ставиться предмет на шафу',
      idea: 'Що додати чи змінити в грі?',
      other: 'Пиши що завгодно',
    },
    contact: 'Контакт (необов’язково)',
    contactHint: 'Пошта чи Telegram, якщо хочеш відповідь. Інакше відгук анонімний',
    send: 'Надіслати',
    cancel: 'Скасувати',
    thanks: 'Дякуємо!',
    thanksNote: 'Відгук уже в нас. Разом з ним ми отримали лише технічне: екран, стиль, мову й браузер, щоб легше знайти баг.',
    close: 'Закрити',
    problems: {
      invalid: 'Напиши хоча б кілька слів',
      limited: 'Забагато відгуків поспіль. Спробуй за кілька хвилин',
      unavailable: 'Зараз не вийшло надіслати. Спробуй пізніше',
      'no-answer': 'Сервер не відповідає. Перевір інтернет і спробуй ще раз',
    },
  },
  privacy: {
    link: 'Приватність',
    title: 'Приватність',
    updated: 'Оновлено 25 грудня 2026',
    sections: [
      {
        heading: 'Коротко',
        body: [
          'Грати можна без акаунта. Ми не показуємо реклами, не ставимо cookies і не стежимо за тобою на інших сайтах. Дані нікому не продаємо й не передаємо.',
        ],
      },
      {
        heading: 'Під час гри',
        body: [
          'Сервер тримає в пам’яті твоє ім’я, аватар і хід гри, поки ти в кімнаті. Чат живе лише в пам’яті кімнати (останні 50 повідомлень) і зникає разом із нею.',
          'Після кожної гри сервер записує в журнал знеособлений підсумок для балансу: без імен, аватарів, кодів кімнат і будь-яких ідентифікаторів гравців.',
        ],
      },
      {
        heading: 'Якщо створиш акаунт',
        body: [
          'Зберігаємо нікнейм, пароль у вигляді хешу (сам пароль ми не знаємо), обраний аватар і прикрасу, а також результати ігор: роль, перемога чи поразка, бали, дата.',
          'Нікнейм, аватар і найкращий рахунок гри самому видно всім у таблиці рекордів.',
          'Пошти чи телефону ми не питаємо, тому забутий пароль відновити не можна.',
        ],
      },
      {
        heading: 'У твоєму браузері',
        body: [
          'У сховищі браузера (localStorage) лежать налаштування, останнє ім’я й аватар, рекорд гри самому і ключ входу в акаунт. Їх бачиш лише ти, і їх стирає очищення даних сайту.',
        ],
      },
      {
        heading: 'Технічні дані',
        body: [
          'IP-адресу сервер використовує лише в пам’яті, щоб обмежити спроби вгадати пароль і надто часті запити. На диск її не записуємо.',
        ],
      },
      {
        heading: 'Відгуки',
        body: [
          'Якщо надішлеш відгук чи баг, ми збережемо його текст, контакт (якщо ти його вказав) і технічне: екран гри, стиль, мову, розмір вікна, браузер і версію гри. Імені, акаунта й IP-адреси з відгуком не зберігаємо.',
          'Відгук лежить у базі й приходить листом на пошту гри через сервіс Resend (США).',
        ],
      },
      {
        heading: 'Донати',
        body: [
          'Кнопка «Підтримати гру» веде на сайт сервісу (Ko-fi чи monobank). Оплата відбувається там: гра не бачить ні картки, ні суми, ні того, хто підтримав.',
        ],
      },
      {
        heading: 'Де це зберігається',
        body: [
          'Сервер гри працює на Render (Франкфурт, Німеччина), база акаунтів і відгуків - у Supabase (Стокгольм, Швеція).',
        ],
      },
      {
        heading: 'Як усе видалити',
        body: [
          'В акаунті є кнопка «Видалити акаунт»: вона одразу й назавжди стирає акаунт разом з усією історією ігор.',
        ],
      },
    ],
    contact: 'Питання - пиши на сторінці гри на GitHub',
    back: 'На головну',
  },
  stickers: {
    title: 'Наліпки',
    names: {
      firstCase: 'Перша справа',
      regular: 'Завсідник',
      quietThief: 'Тихий злодій',
      masterOfDisguise: 'Майстер маскування',
      gotYou: 'Викрив!',
      sharpEye: 'Око-алмаз',
      loneWolf: 'Самотній вовк',
      recordHolder: 'Рекордсмен',
    },
    goals: {
      firstCase: () => 'Зіграй гру з друзями',
      regular: (goal) => `Зіграй ${goal} ігор з друзями`,
      quietThief: () => 'Виграй злодієм',
      masterOfDisguise: (goal) => `Виграй злодієм ${goal} разів`,
      gotYou: (goal) => `Викрий злодія з командою ${goal} рази`,
      sharpEye: (goal) => `Постав правильно ${goal} предметів`,
      loneWolf: (goal) => `Пройди ${goal} рівнів самому`,
      recordHolder: (goal) => `Набери ${goal} балів самому`,
    },
    progress: (have, goal) => `${have} з ${goal}`,
    unlocks: (accessory) => `Відкриває: ${accessory}`,
    wear: 'Надіти',
    wearing: 'Надіто',
    takeOff: 'Зняти',
    accessories: {
      fedora: 'капелюх детектива',
      bowtie: 'метелик',
      eyepatch: 'пов’язка на око',
      tophat: 'циліндр',
      monocle: 'монокль',
      glasses: 'окуляри',
      scarf: 'шарф',
      crown: 'корона',
    },
    pick: 'Прикраса',
    none: 'Без прикраси',
    earned: 'Нова наліпка!',
    later: 'Пізніше',
  },
  records: {
    open: 'Рекорди',
    title: 'Рекорди: самому',
    period: 'За який час',
    periods: { week: 'Тиждень', all: 'Весь час' },
    loading: 'Гортаю архів…',
    empty: 'Тут ще порожньо. Зіграй першим!',
    guest: 'Увійди в акаунт, і твій рекорд потрапить у таблицю.',
    you: 'ти',
    points: (score) => `${score} б.`,
    close: 'Закрити',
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
    place: 'Місце',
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
  map: {
    title: 'Де сталася крадіжка?',
    levels: { apartment: 'легко', cafe: 'середньо', museum: 'складно', random: 'як пощастить' },
    notes: {
      apartment: 'Тут усе на видноті. Майже',
      cafe: 'За стійкою щось ховають. Омар усе бачив, але мовчить',
      museum: 'Руками не чіпати! Злодій цієї таблички не читав',
      random: 'Щораунду інше місце. Яке саме, не знає навіть злодій',
    },
    change: 'Змінити',
    choose: 'Обрати місце',
    back: 'Назад',
  },
  roomRules: {
    label: 'Правила',
    usual: 'звичайні',
    title: 'Правила кімнати',
    hint: 'Більше часу й менше зайвого - легше свідкам, навпаки - злодієві',
    names: {
      lookSeconds: 'Погляд на кімнату',
      rebuildMinutes: 'Час на відновлення',
      extraItems: 'Зайвих предметів у наборі',
      correctToWin: 'Правильних предметів для перемоги',
    },
    values: {
      lookSeconds: (value) => `${value} с`,
      rebuildMinutes: (value) => `${value} хв`,
      extraItems: (value) => `${value}`,
      correctToWin: (value) => `${value} з 18`,
    },
    short: {
      lookSeconds: (value) => `погляд ${value} с`,
      rebuildMinutes: (value) => `відновлення ${value} хв`,
      extraItems: (value) => `зайвих ${value}`,
      correctToWin: (value) => `перемога ${value} з 18`,
    },
    reset: 'Звичайні',
    done: 'Готово',
  },
  playerLeft: (name) => `${name} більше не грає`,
  role: {
    stamp: 'Таємно',
    folder: 'Справа про качку',
    hold: 'Утримуй, щоб побачити свою роль. Нікому не показуй',
    witness: {
      title: 'Ти свідок',
      task: 'Запам’ятай кімнату. Коли згасне світло, злодій може щось змінити',
    },
    detective: {
      title: 'Ти детектив',
      task: 'Кімнати не побачиш і предметів не ставиш. Розпитуй свідків і відкрий дві картки: їх вистачить на всю гру',
    },
    thief: { title: 'Ти злодій', task: 'Коли згасне світло, зможеш щось змінити в кімнаті. Потім зіпсуй відновлення й не видай себе' },
  },
  vote: {
    title: 'Хто злодій?',
    pick: 'Натисни картку того, кого підозрюєш',
    canChange: 'Голос є. Ще можна передумати',
    hasVoted: 'голос є',
    voted: (count, total) => `Голоси: ${count}/${total}`,
    needed: (round, rounds, votes) =>
      `Раунд ${round} з ${rounds}. Злодія викриють ${votes} ${votes === 1 ? 'голос' : 'голоси'}`,
  },
  break: {
    title: 'Злодія не викрито',
    round: (round, rounds) => `Раунд ${round} з ${rounds}`,
    note: 'Злодій той самий і досі серед вас. Зараз буде нова кімната, а твій бік може змінитися',
  },
  chat: {
    title: 'Чат',
    unread: (count) => `Нових: ${count}`,
    close: 'Закрити чат',
    placeholder: 'Повідомлення',
    send: 'Надіслати',
    closed: 'Під час погляду чат мовчить',
    empty: 'Тут поки тихо. Напиши першим',
    people: 'Гравці',
    back: 'До чату',
    muteHint: 'Приховані повідомлення не бачиш лише ти. Інші про це не знають',
    hide: 'Приховати',
    show: 'Показати',
  },
  detective: {
    badge: 'детектив',
    you: 'Ти детектив',
    lookNote: 'Свідки зараз дивляться на кімнату. Запам’ятай, хто з якого боку: потім розпитаєш',
    againNote: 'Кімнату показують удруге: злодій щось змінив або вдає. Спитай, хто що помітив',
    side: (side) => sides[side],
    rebuildNote: 'Ставлять предмети свідки. Ти підказуєш і відкриваєш картки',
    cardsLeft: (count) => `Карток лишилося: ${count} з 2`,
    cardsTitle: 'Картки детектива',
    onlyYou: 'Кожна картка - одна на всю гру. Відповідь бачиш лише ти',
    cards: { item: 'Перевірити предмет', set: 'Перевірити набір' },
    hints: {
      item: 'Чи чіпав злодій цей предмет у темряві цього раунду',
      set: 'Чи були ці 2 предмети в кімнаті до темряви. Де стояли, картка не каже',
    },
    choose: 'Обрати',
    pick: (count) => (count === 1 ? 'Обери предмет' : `Обери ${count} предмети`),
    open: 'Відкрити картку',
    back: 'Назад',
    close: 'Закрити',
    round: (round) => `Раунд ${round}`,
    touched: (item) => `${item}: злодій чіпав`,
    untouched: (item) => `${item}: злодій не чіпав`,
    inRoom: (item) => `${item}: був у кімнаті`,
    notInRoom: (item) => `${item}: зайвий`,
    revealed: (lines) => `Картки детектива: ${lines}`,
  },
  prints: {
    big: 'великі лапи',
    small: 'маленькі лапки',
    odd: 'незвичайні лапи',
    smudged: 'змазаний',
    wouldLeave: (print) => `Такий слід лишив би: ${print}`,
    legend: 'біля імені - слід, який лишив би гравець, якби був злодієм. Це ще не доказ',
  },
  look: {
    side: (side) => `Твій бік: ${sides[side]}`,
    wardrobe: 'Шафу можна відчинити натиском',
    changed: 'Чи щось змінилося? Відновлювати треба кімнату, якою вона була до темряви',
    footprint: (print) => `На підлозі слід: ${print}`,
  },
  dark: {
    title: 'Світло згасло',
    hush: 'Тсс…',
    wait: 'Злодій у кімнаті. Світло ввімкнеться, щойно він закінчить',
    pickTrick: 'Натисни предмет біля жовтих міток, щоб його змінити, або саму мітку, щоб підкинути зайвий',
    shelves: {
      all: 'Звідси дістаєш до всіх полиць шафи',
      some: 'Звідси дістаєш лише до полиць у своїй половині шафи',
      none: 'До полиць шафи звідси не дістати',
    },
    pickCell: 'Забери предмет, натисни мітку, щоб переставити, або інший предмет, щоб поміняти їх місцями',
    take: (item) => `Забрати: ${item}`,
    changed: 'Ось що побачать усі. Натисни «Готово» або поверни, як було',
    cancel: 'Повернути, як було',
    finish: 'Готово',
    changeNothing: 'Нічого не чіпати',
    leavePrint: 'Чужий слід',
    pickPrintCell: 'Натисни мітку, де лишити чужий слід. Предмети лишаться на місцях',
    back: 'Назад',
    bluff: 'Обманка',
    bluffReady: 'Усі побачать кімнату вдруге й шукатимуть зміну, якої немає',
  },
  sound: { volume: 'Гучність' },
  settings: {
    title: 'Налаштування',
    sound: 'Звук',
    mute: 'Вимкнути звук',
    language: 'Мова',
    camera: 'Обертання камери',
    cameraSpeeds: { slow: 'Повільно', normal: 'Середньо', fast: 'Швидко' },
    quality: 'Графіка',
    qualities: { high: 'Висока', low: 'Низька' },
    motion: 'Анімація',
    motions: { system: 'Авто', less: 'Менше', more: 'Повна' },
    look: 'Стиль',
    looks: { board: 'Дошка', papercut: 'Аплікація', noir: 'Комікс' },
    done: 'Готово',
  },
  menu: {
    title: 'Меню',
    notPaused: 'Гра не зупиняється.',
    paused: 'Пауза: час стоїть, доки не повернешся.',
    resume: 'Назад до гри',
    leave: 'Вийти з гри',
    leaveQuestion: 'Вийти з гри?',
    // Однаково для всіх: текст не має видати роль тому, хто сидить поруч.
    leaveWarning:
      'Повернутися в цей раунд не можна, лише зайти в наступний. Якщо виходить злодій, раунд закінчується без переможця.',
    stay: 'Лишитися',
  },
  waiting: 'Раунд триває. Зайдеш у наступному',
  leave: 'Вийти',
  interlude: {
    dark: { title: 'Світло гасне', note: 'Злодій у кімнаті. Решта - тихо чекаємо' },
    rebuild: { title: 'Відновіть кімнату', note: 'як було до темряви' },
    vote: { title: 'Хто злодій?', note: 'час голосувати' },
    soloDark: 'Злодій у кімнаті. Тихо чекаємо',
  },
  solo: {
    level: (level) => `Рівень ${level}`,
    lives: (lives, total) => `Серця: ${lives} з ${total}`,
    score: (score) => `Рахунок: ${score}`,
    done: 'Готово',
    passed: 'Пройдено',
    failed: 'Мінус серце',
    over: 'Гру закінчено',
    next: 'Далі',
    again: 'Ще раз',
    best: (score) => `Рекорд: ${score}`,
    newRecord: 'Новий рекорд!',
    loading: 'Готуємо кімнату…',
    lost: 'Зв’язок обірвався, і гру перервано',
    restart: 'Почати знову',
    leaveWarning: 'Гра закінчиться, а рахунок не запишеться в рекорд.',
  },
  rebuild: {
    handNote: 'як було до темряви!',
    done: (count, total) => `Готово ${count}/${total}`,
    players: 'Гравці',
    sides: { north: 'Пн', east: 'Сх', south: 'Пд', west: 'Зх' },
    isDone: 'готово',
  },
  reveal: {
    yours: 'Як вийшло',
    actual: 'Як було',
    correct: (count, total) => `Правильно ${count} з ${total}`,
    total: (count, total) => `За всю гру правильно ${count} з ${total}`,
    totalOf: (count, total, needed) => `Правильно ${count} з ${total}, треба було ${needed}`,
    round: (round) => `Раунд ${round}`,
    score: (round, count, total) => `Раунд ${round}: ${count}/${total}`,
    teamWins: 'Справу розкрито',
    roomsRestored: 'Усе на місці',
    thiefWins: 'Злодій утік',
    thiefLeft: 'Злодій утік по-справжньому',
    taken: (item) => `У темряві забрали: ${item}`,
    moved: (item) => `У темряві переставили: ${item}`,
    hidden: (item) => `У темряві сховали в шафу: ${item}`,
    shelved: (item) => `У темряві поставили на полицю: ${item}`,
    added: (item) => `У темряві підкинули: ${item}`,
    swapped: (a, b) => `Поміняли місцями: ${a} і ${b}`,
    framed: 'У темряві лишили чужий слід',
    untouched: 'У темряві нічого не чіпали',
    bluffed: 'У темряві була лише обманка',
    votes: (count) => `Голосів: ${count}`,
    thief: 'злодій',
    skip: 'Пропустити',
    again: 'Нова гра',
    toLobby: 'У лобі',
    waitingForHost: 'Чекаємо на ведучого',
  },
  tray: {
    label: 'Набір предметів',
    pickItem: 'Віднови, як було спочатку',
    pickItemAfterDark: 'Віднови, як було до темряви',
    pickCell: 'Натисни мітку або відчини шафу',
    pickOpenCell: 'Натисни мітку',
    moveOrRemove: 'Пересунь або прибери',
    full: 'Місць більше немає',
    remove: 'Прибрати',
    placed: (count, max) => `${count} з ${max}`,
  },
}
