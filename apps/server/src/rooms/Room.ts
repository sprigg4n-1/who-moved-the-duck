import { randomUUID } from 'node:crypto'
import {
  type AccessoryId,
  type AvatarId,
  canStart,
  DEFAULT_RULES,
  MAX_PLAYERS,
  type PlaceChoice,
  type Player,
  type Profile,
  type RoomError,
  type RoomState,
  type Rules,
} from '@duck/shared'

import { Chat } from './Chat.ts'

/** token знає лише сам гравець, тому в RoomState він не потрапляє. */
export type Member = Player & { token: string }

/** Одна кімната: хто в ній сидить і чи можна почати. Про мережу нічого не знає. */
export class Room {
  readonly code: string
  readonly #minPlayers: number
  #members: Member[] = []
  #hostId = ''
  #placeId: PlaceChoice = 'apartment'
  #rules = DEFAULT_RULES
  #phase: RoomState['phase'] = 'lobby'
  readonly chat = new Chat()

  constructor(code: string, minPlayers: number) {
    this.code = code
    this.#minPlayers = minPlayers
  }

  get isEmpty(): boolean {
    return this.#members.length === 0
  }

  get onlinePlayers(): Member[] {
    return this.#members.filter((member) => member.isOnline)
  }

  get onlineIds(): string[] {
    return this.onlinePlayers.map((member) => member.id)
  }

  get takenAvatars(): AvatarId[] {
    return this.#members.map((member) => member.avatar)
  }

  /** Чому новий гравець не може зайти, або null, якщо може. */
  get closedFor(): RoomError | null {
    return this.#members.length >= MAX_PLAYERS ? 'full' : null
  }

  /** accessory - прикраса з акаунта гравця. Від клієнта її не беремо. */
  join(profile: Profile, accessory: AccessoryId | null = null): Member | RoomError {
    if (this.closedFor) return this.closedFor
    if (this.takenAvatars.includes(profile.avatar)) return 'avatar-taken'

    const member: Member = {
      name: profile.name,
      avatar: profile.avatar,
      accessory,
      id: randomUUID(),
      token: randomUUID(),
      isReady: false,
      isOnline: true,
    }
    this.#members.push(member)
    if (this.#members.length === 1) this.#hostId = member.id
    return member
  }

  findByToken(token: string): Member | undefined {
    return this.#members.find((member) => member.token === token)
  }

  setOnline(playerId: string, isOnline: boolean): void {
    const member = this.#find(playerId)
    if (member) member.isOnline = isOnline
  }

  setReady(playerId: string, isReady: boolean): void {
    const member = this.#find(playerId)
    if (member && this.#phase === 'lobby') member.isReady = isReady
  }

  get placeId(): PlaceChoice {
    return this.#placeId
  }

  setPlace(byId: string, placeId: PlaceChoice): boolean {
    if (byId !== this.#hostId || this.#phase !== 'lobby') return false
    this.#placeId = placeId
    return true
  }

  get rules(): Rules {
    return this.#rules
  }

  setRules(byId: string, rules: Rules): boolean {
    if (byId !== this.#hostId || this.#phase !== 'lobby') return false
    this.#rules = rules
    return true
  }

  /** Якщо вийшов ведучий, ним стає наступний гравець, найкраще - той, хто на зв'язку. */
  remove(playerId: string): void {
    this.#members = this.#members.filter((member) => member.id !== playerId)
    if (this.#hostId !== playerId) return
    const next = this.#members.find((member) => member.isOnline) ?? this.#members[0]
    this.#hostId = next?.id ?? ''
  }

  canKick(byId: string, playerId: string): boolean {
    return byId === this.#hostId && byId !== playerId && this.#find(playerId) !== undefined
  }

  /** Починає гру, якщо це ведучий і всі готові. */
  start(byId: string): boolean {
    if (byId !== this.#hostId || !canStart(this.toState())) return false
    this.#phase = 'playing'
    return true
  }

  /** Наступний раунд одразу після попереднього. Готовність уже не питаємо. */
  canPlayAgain(byId: string): boolean {
    return (
      byId === this.#hostId &&
      this.#phase === 'playing' &&
      this.onlineIds.length >= this.#minPlayers
    )
  }

  getMember(playerId: string): Member | undefined {
    return this.#find(playerId)
  }

  getName(playerId: string): string | undefined {
    return this.#find(playerId)?.name
  }

  isHost(playerId: string): boolean {
    return playerId === this.#hostId
  }

  returnToLobby(): void {
    this.#phase = 'lobby'
    for (const member of this.#members) member.isReady = false
  }

  toState(): RoomState {
    return {
      code: this.code,
      phase: this.#phase,
      hostId: this.#hostId,
      placeId: this.#placeId,
      rules: this.#rules,
      players: this.#members.map(({ token: _secret, ...player }) => player),
      minPlayers: this.#minPlayers,
    }
  }

  #find(playerId: string): Member | undefined {
    return this.#members.find((member) => member.id === playerId)
  }
}
