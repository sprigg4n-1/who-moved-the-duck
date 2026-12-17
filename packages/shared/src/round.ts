import type { Side } from './look.ts'
import type { Profile } from './room.ts'
import type { Winner } from './scoring.ts'
import type { Cell, ItemId, Placement } from './types.ts'

export type Role = 'witness' | 'thief'

/** Учасник раунду. Лишається тут, навіть якщо вийшов: його мітки - теж докази. */
export type RoundPlayer = Profile & { id: string; side: Side; hasLeft: boolean }

/** Хто з гравців стосується предмета: тримає його або рухав останнім. */
export type ItemPlayers = Partial<Record<ItemId, string>>

/** Хто за кого проголосував: id гравця -> id підозрюваного. */
export type Votes = Record<string, string>

/**
 * Що злодій зробив у темряві: забрав (to: null), підкинув зайве (from: null)
 * або переставив.
 */
export type Trick = { item: ItemId; from: Cell | null; to: Cell | null }

type SharedRoom = { players: RoundPlayer[]; side: Side; placed: Placement; movedBy: ItemPlayers }

/**
 * Раунд очима одного гравця. Сервер надсилає кожному своє: роль - лише власну,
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
      endsIn: number
      side: Side
      visible: Placement
      /** Другий погляд: злодій щось змінив. */
      isAgain: boolean
    }
  | {
      /** Світло згасло, злодій сам у кімнаті. Скільки це триває, гравцям не кажемо. */
      phase: 'dark'
      side: Side
      /** Лише для злодія, у свідка null. room - уся кімната разом із його зміною. */
      thiefTurn: { room: Placement; hasChanged: boolean } | null
    }
  | (SharedRoom & {
      phase: 'rebuild'
      endsIn: number
      heldBy: ItemPlayers
      done: string[]
      /** Злодій щось змінив: відновлювати треба те, що було до темряви. */
      wasChanged: boolean
    })
  | (SharedRoom & { phase: 'vote'; endsIn: number; voted: string[]; myVote: string | null })
  | (SharedRoom & {
      phase: 'reveal'
      /** Як було до темряви. */
      actual: Placement
      /** null - злодій нічого не змінив. */
      trick: Trick | null
      votes: Votes
      thiefId: string
      /** null - злодій вийшов із гри, і переможця немає. */
      winner: Winner | null
      /** Ведучий пропустив анімацію. */
      isSkipped: boolean
    })
