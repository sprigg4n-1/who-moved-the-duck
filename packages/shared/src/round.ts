import type { Side } from './look.ts'
import type { ItemId, Placement } from './types.ts'

/** Хто з гравців стосується предмета: тримає його або рухав останнім. */
export type ItemPlayers = Partial<Record<ItemId, string>>

/**
 * Раунд очима одного гравця. Сервер надсилає кожному своє: під час погляду там
 * лише предмети, видимі з його боку, а справжня розстановка - тільки в розв'язці.
 * endsIn - скільки мілісекунд лишилося: годинники гравців можуть відрізнятися.
 */
export type RoundState =
  | { phase: 'waiting' }
  | { phase: 'look'; endsIn: number; side: Side; visible: Placement }
  | {
      phase: 'rebuild'
      endsIn: number
      side: Side
      placed: Placement
      heldBy: ItemPlayers
      movedBy: ItemPlayers
      sides: Record<string, Side>
      done: string[]
    }
  | {
      phase: 'reveal'
      side: Side
      placed: Placement
      movedBy: ItemPlayers
      actual: Placement
    }
