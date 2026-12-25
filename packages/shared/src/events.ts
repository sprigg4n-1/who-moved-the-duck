import type { Account, AccountError, Credentials, History, Leaderboard, LeaderboardPeriod, Session } from './account.ts'
import type { ChatMessage } from './chat.ts'
import type { Feedback, FeedbackError } from './feedback.ts'
import type { PlaceChoice } from './places.ts'
import type { AvatarId, Profile, RoomState } from './room.ts'
import type { CheckRequest, RoundState, TrickRequest } from './round.ts'
import type { Rules } from './rules.ts'
import type { SoloState } from './solo.ts'
import type { AccessoryId, StickerId } from './stickers.ts'
import type { Cell, ItemId } from './types.ts'

export type RoomError = 'not-found' | 'full' | 'avatar-taken' | 'invalid'

/** Чому сервер закрив гравцеві кімнату: прибрав ведучий або місце зайняла інша вкладка. */
export type ClosedReason = 'kicked' | 'replaced'

/** Місце в кімнаті. token - секрет гравця: з ним він повертається після перезавантаження. */
export type Seat = { playerId: string; token: string; room: RoomState }

export type Result<T, E = RoomError> = { ok: true; value: T } | { ok: false; error: E }

type Reply<T, E = RoomError> = (result: Result<T, E>) => void
type AccountReply<T> = Reply<T, AccountError>

export type ClientToServerEvents = {
  'room:create': (profile: Profile, reply: Reply<Seat>) => void
  /** Чи можна зайти і які аватари вже зайняті. */
  'room:peek': (data: { code: string }, reply: Reply<{ takenAvatars: AvatarId[] }>) => void
  'room:join': (data: { code: string; profile: Profile }, reply: Reply<Seat>) => void
  'room:resume': (data: { code: string; token: string }, reply: Reply<Seat>) => void
  'room:ready': (data: { isReady: boolean }) => void
  /** Ведучий обирає місце, поки всі в лобі. */
  'room:place': (data: { placeId: PlaceChoice }) => void
  /** Ведучий змінює правила, теж лише в лобі. */
  'room:rules': (rules: Rules) => void
  'room:kick': (data: { playerId: string }) => void
  'room:start': () => void
  /** Ведучий повертає всіх у лобі після розв'язки. */
  'room:lobby': () => void
  'room:leave': () => void
  /** Відчинити шафу під час погляду. Вміст сервер надсилає лише тому, хто її відчинив. */
  'round:open-wardrobe': () => void
  /** Злодій щось змінює. Сам бачить це одразу, решта - коли він закінчить. */
  'round:trick': (request: TrickRequest) => void
  /** Злодій скасовує свою зміну. */
  'round:untrick': () => void
  /** Злодій закінчив, навіть якщо нічого не змінив. */
  'round:trick-done': () => void
  /** Взяти предмет або відпустити (null). Повтор продовжує тримання. */
  'round:hold': (data: { item: ItemId | null }) => void
  /** Поставити предмет, який тримаю. */
  'round:place': (data: { cell: Cell }) => void
  /** Прибрати з кімнати предмет, який тримаю. */
  'round:remove': () => void
  'round:done': (data: { isDone: boolean }) => void
  'round:vote': (data: { playerId: string }) => void
  /** Детектив відкриває картку під час відновлення або голосування. */
  'round:check': (request: CheckRequest) => void
  /** Ведучий пропускає анімацію розв'язки. */
  'round:skip': () => void
  /** Повідомлення в чат кімнати. Сервер відкидає порожні, задовгі, зачасті й під час погляду. */
  'chat:send': (data: { text: string }) => void
  /** Почати гру самому. Гравець виходить з кімнати, якщо був у ній. Під час раунду - ті самі round:*. */
  'solo:start': () => void
  /** Після підсумку раунду: наступний рівень. */
  'solo:next': () => void
  'solo:leave': () => void
  /** Меню в грі самому: час зупиняється, поки гравець його не закриє. */
  'solo:pause': () => void
  'solo:resume': () => void
  /** Новий акаунт. Після нього гравець одразу увійшов. */
  'account:register': (data: Credentials, reply: AccountReply<Session>) => void
  'account:login': (data: Credentials, reply: AccountReply<Session>) => void
  /** Увійти збереженим токеном, наприклад після перезавантаження. */
  'account:resume': (data: { token: string }, reply: AccountReply<Account>) => void
  'account:logout': () => void
  /** Запам'ятати аватар, з яким гравець грав останнім. */
  'account:avatar': (data: { avatar: AvatarId }) => void
  /** Надіти прикрасу з наліпок (null - зняти). Сервер перевіряє, що її відкрито. */
  'account:accessory': (data: { accessory: AccessoryId | null }, reply: AccountReply<null>) => void
  /** «Мої справи»: статистика й останні ігри того, хто увійшов. */
  'account:history': (reply: AccountReply<History>) => void
  /** Рекорди гри самому. Дивитися може й гість. */
  'account:leaderboard': (data: { period: LeaderboardPeriod }, reply: AccountReply<Leaderboard>) => void
  /** Видалити акаунт назавжди. Пароль - щоб не видалити випадково чи з чужого пристрою. */
  'account:delete': (data: { password: string }, reply: AccountReply<null>) => void
  /** Відгук або баг: сервер зберігає його й надсилає розробникові на пошту. */
  'feedback:send': (data: Feedback, reply: (result: Result<null, FeedbackError>) => void) => void
}

export type ServerToClientEvents = {
  'room:state': (room: RoomState) => void
  /** Гравець вийшов назовсім. */
  'room:left': (name: string) => void
  /** Після гри: наліпки, які гравець щойно отримав. */
  'account:stickers': (stickers: StickerId[]) => void
  'round:state': (round: RoundState) => void
  'room:closed': (reason: ClosedReason) => void
  /** Останні повідомлення: щойно гравець сів у кімнату. */
  'chat:history': (messages: ChatMessage[]) => void
  'chat:message': (message: ChatMessage) => void
  'solo:state': (solo: SoloState) => void
}
