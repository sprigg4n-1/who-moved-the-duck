import type { Side } from './look.ts'
import type { PlaceId } from './places.ts'
import type { Profile } from './room.ts'
import type { Winner } from './scoring.ts'
import type { Cell, ItemId, Placement } from './types.ts'

export type Role = 'witness' | 'thief' | 'detective'

/** З якої кількості гравців у грі є детектив. */
export const DETECTIVE_FROM = 5

/** Скільки предметів детектив перевіряє карткою набору. */
export const SET_CHECK_SIZE = 2

/**
 * Картки детектива, кожна одна на всю гру. item - чи чіпав злодій цей предмет
 * у темряві цього раунду, set - чи були предмети в кімнаті до темряви.
 */
export type CheckKind = 'item' | 'set'

export type CheckRequest =
  | { kind: 'item'; item: ItemId }
  | { kind: 'set'; items: ItemId[] }

/** Відкрита картка й відповідь. Її бачить лише детектив, а всі - у розв'язці. */
export type Check =
  | { kind: 'item'; round: number; item: ItemId; wasTouched: boolean }
  | { kind: 'set'; round: number; items: { item: ItemId; wasInRoom: boolean }[] }

/** Дошка детектива: хто з якого боку дивиться і які картки вже відкрито. */
export type Desk = { players: RoundPlayer[]; checks: Check[] }

/** Вид сліду. Однаковий лишають щонайменше двоє гравців, тож винного він не називає. */
export type Print = 'big' | 'small' | 'odd' | 'smudged'

export type Footprint = { print: Print; cell: Cell }

/**
 * Учасник раунду. Лишається тут, навіть якщо вийшов: його мітки - теж докази.
 * print - який слід лишило б його звірятко, це знають усі.
 */
export type RoundPlayer = Profile & {
  id: string
  side: Side
  print: Print
  hasLeft: boolean
  /** Хто детектив, знають усі. Кімнати він не бачить, тож його бік нічого не значить. */
  isDetective: boolean
}

/** Хто з гравців стосується предмета: тримає його або рухав останнім. */
export type ItemPlayers = Partial<Record<ItemId, string>>

/** Хто за кого проголосував: id гравця -> id підозрюваного. */
export type Votes = Record<string, string>

/**
 * Що злодій зробив у темряві. change - забрав (to: null), підкинув зайве
 * (from: null) або переставив, swap - поміняв місцями, print - лишив чужий слід,
 * bluff - нічого не змінив, але змусив усіх шукати.
 */
export type Trick =
  | { kind: 'change'; item: ItemId; from: Cell | null; to: Cell | null }
  | { kind: 'swap'; items: [ItemId, ItemId] }
  | { kind: 'print' }
  | { kind: 'bluff' }

/**
 * Чого хоче злодій. change: item без cell - забрати, item і cell - переставити,
 * лише cell - підкинути туди випадковий зайвий предмет.
 */
export type TrickRequest =
  | { kind: 'change'; item: ItemId | null; cell: Cell | null }
  | { kind: 'swap'; items: [ItemId, ItemId] }
  | { kind: 'print'; print: Print; cell: Cell }
  | { kind: 'bluff' }

/** Хід злодія. room і footprint - те, що побачать усі, разом із його зміною. */
export type ThiefTurn = {
  room: Placement
  footprint: Footprint | null
  trick: Trick | null
  /** Які чужі сліди він може лишити. */
  fakePrints: Print[]
}

/** Закінчений раунд. До розв'язки його не бачить ніхто. */
export type PastRound = {
  placeId: PlaceId
  placed: Placement
  movedBy: ItemPlayers
  /** Як було до темряви. */
  actual: Placement
  correct: ItemId[]
  /** null - злодій нічого не зробив. */
  trick: Trick | null
  votes: Votes
}

type SharedRoom = {
  placeId: PlaceId
  players: RoundPlayer[]
  side: Side
  placed: Placement
  movedBy: ItemPlayers
}

/**
 * Гра очима одного гравця. Сервер надсилає кожному своє: роль - лише власну,
 * під час погляду - лише предмети, видимі з його боку. Усю кімнату бачить тільки
 * злодій, коли він у ній сам. Решті справжня розстановка,
 * голоси та злодій з'являються тільки в розв'язці.
 * endsIn - скільки мілісекунд лишилося: годинники гравців можуть відрізнятися.
 */
export type RoundState =
  | { phase: 'waiting' }
  | { phase: 'role'; endsIn: number; role: Role }
  | {
      phase: 'look'
      placeId: PlaceId
      endsIn: number
      side: Side
      /** Предмети в шафі є тут лише тоді, коли гравець її відчинив. */
      visible: Placement
      /** Другий погляд: злодій щось змінив або лише вдає. */
      isAgain: boolean
      /** Слід після злодія, якщо його видно з цього боку. */
      footprint: Footprint | null
      /** Лише для детектива: кімнати він не бачить, visible у нього порожній. */
      desk: Desk | null
    }
  | {
      /** Світло згасло, злодій сам у кімнаті. Скільки це триває, гравцям не кажемо. */
      phase: 'dark'
      placeId: PlaceId
      side: Side
      /** Набір цього раунду: справжні предмети разом із зайвими. */
      items: ItemId[]
      /** Лише для злодія, у свідка null. */
      thiefTurn: ThiefTurn | null
      desk: Desk | null
    }
  | (SharedRoom & {
      phase: 'rebuild'
      endsIn: number
      /** Набір цього раунду: справжні предмети разом із зайвими. */
      items: ItemId[]
      heldBy: ItemPlayers
      done: string[]
      /** Був другий погляд: відновлювати треба те, що було до темряви. */
      wasChanged: boolean
      /** Скільки предметів було в кімнаті до темряви: більше поставити не можна. */
      maxPlaced: number
      /** Лише для детектива: зараз можна відкривати картки. */
      desk: Desk | null
    })
  | (SharedRoom & {
      phase: 'vote'
      endsIn: number
      voted: string[]
      myVote: string | null
      /** Який це раунд, починаючи з 1. */
      round: number
      /** Скільки голосів викриють злодія. */
      votesNeeded: number
      /** Набір цього раунду: з нього детектив обирає предмети для карток. */
      items: ItemId[]
      desk: Desk | null
    })
  | {
      /**
       * Злодія не викрито, далі новий раунд. Більше нічого не кажемо: ні голосів,
       * ні скільки предметів стоїть правильно.
       */
      phase: 'break'
      endsIn: number
      nextRound: number
    }
  | {
      phase: 'reveal'
      players: RoundPlayer[]
      side: Side
      /** Усі зіграні раунди по порядку. */
      rounds: PastRound[]
      /** Правильні предмети за всі раунди й скільки треба, щоб виграти без викриття. */
      total: { correct: number; possible: number; needed: number }
      thiefId: string
      /** Злодія викрили голосуванням. */
      isCaught: boolean
      /** null - злодій вийшов із гри, і переможця немає. */
      winner: Winner | null
      /** Ведучий пропустив анімацію. */
      isSkipped: boolean
      /** Картки, які відкрив детектив. */
      checks: Check[]
    }
