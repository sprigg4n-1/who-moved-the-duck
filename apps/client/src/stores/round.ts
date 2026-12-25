import type {
  Cell,
  ItemId,
  ItemPlayers,
  Placement,
  RoundPlayer,
  RoundState,
  TrickRequest,
  CheckRequest,
} from '@duck/shared'
import { SOLO_PLAYER_ID } from '@duck/shared'
import { useMemo } from 'react'
import { create } from 'zustand'
import { AVATAR_COLOR } from '../avatars/colors'
import { socket } from '../net/socket'
import { useMyId, useRoom } from './room'

type RoundStore = {
  /** Останнє, що прислав сервер. Клієнт нічого тут не вигадує, лише показує. */
  round: RoundState | null
  /** Коли закінчиться фаза за годинником цього комп'ютера. */
  endsAt: number
  /** Гра самому на паузі: скільки мілісекунд лишилося. null - час іде. */
  pausedLeft: number | null
  openWardrobe: () => void
  /** Злодій щось змінює. */
  playTrick: (request: TrickRequest) => void
  cancelTrick: () => void
  /** Злодій закінчив свій хід. */
  finishTrick: () => void
  hold: (item: ItemId | null) => void
  place: (cell: Cell) => void
  remove: () => void
  setDone: (isDone: boolean) => void
  vote: (playerId: string) => void
  check: (request: CheckRequest) => void
  /** Ведучий пропускає анімацію розв'язки. */
  skip: () => void
}

export const useRound = create<RoundStore>()((set) => {
  socket.on('round:state', (round) => {
    set({ round, endsAt: 'endsIn' in round ? Date.now() + round.endsIn : 0 })
  })
  socket.on('room:state', ({ phase }) => {
    if (phase === 'lobby') set({ round: null })
  })
  useRoom.subscribe(({ view }, previous) => {
    if (previous.view.kind === 'inside' && view.kind !== 'inside') set({ round: null })
  })

  return {
    round: null,
    endsAt: 0,
    pausedLeft: null,
    openWardrobe: () => socket.emit('round:open-wardrobe'),
    playTrick: (request) => socket.emit('round:trick', request),
    cancelTrick: () => socket.emit('round:untrick'),
    finishTrick: () => socket.emit('round:trick-done'),
    hold: (item) => socket.emit('round:hold', { item }),
    place: (cell) => socket.emit('round:place', { cell }),
    remove: () => socket.emit('round:remove'),
    setDone: (isDone) => socket.emit('round:done', { isDone }),
    vote: (playerId) => socket.emit('round:vote', { playerId }),
    check: (request) => socket.emit('round:check', request),
    skip: () => socket.emit('round:skip'),
  }
})

const NOTHING_PLACED: Placement = {}
const NOBODY: ItemPlayers = {}

const getRebuild = ({ round }: RoundStore) => (round?.phase === 'rebuild' ? round : null)

export const usePlaced = () => useRound((state) => getRebuild(state)?.placed ?? NOTHING_PLACED)
export const useHeldBy = () => useRound((state) => getRebuild(state)?.heldBy ?? NOBODY)
export const useMovedBy = () => useRound((state) => getRebuild(state)?.movedBy ?? NOBODY)

/** Предмет, який зараз тримаю я. */
export function useMyItem(): ItemId | null {
  const heldBy = useHeldBy()
  // Поза кімнатою відновлювати можна лише в грі самому.
  const myId = useMyId() ?? SOLO_PLAYER_ID
  const entry = Object.entries(heldBy).find(([, holder]) => holder === myId)
  return (entry?.[0] as ItemId | undefined) ?? null
}

const NO_PLAYERS: RoundPlayer[] = []

/** Колір кожного учасника раунду за його id, навіть якщо він уже вийшов. */
export function usePlayerColors(): Record<string, string> {
  const players = useRound(({ round }) =>
    round && 'players' in round ? round.players : NO_PLAYERS,
  )
  return useMemo(
    () => Object.fromEntries(players.map(({ id, avatar }) => [id, AVATAR_COLOR[avatar]])),
    [players],
  )
}
