import type { Cell, ItemId, ItemPlayers, Placement, RoundState } from '@duck/shared'
import { create } from 'zustand'
import { socket } from '../net/socket'
import { useMyId, useRoom } from './room'

type RoundStore = {
  /** Останнє, що прислав сервер. Клієнт нічого тут не вигадує, лише показує. */
  round: RoundState | null
  /** Коли закінчиться фаза за годинником цього комп'ютера. */
  endsAt: number
  hold: (item: ItemId | null) => void
  place: (cell: Cell) => void
  remove: () => void
  setDone: (isDone: boolean) => void
}

export const useRound = create<RoundStore>()((set) => {
  socket.on('round:state', (round) =>
    set({ round, endsAt: 'endsIn' in round ? Date.now() + round.endsIn : 0 }),
  )
  socket.on('room:state', ({ phase }) => {
    if (phase === 'lobby') set({ round: null })
  })
  useRoom.subscribe(({ view }, previous) => {
    if (previous.view.kind === 'inside' && view.kind !== 'inside') set({ round: null })
  })

  return {
    round: null,
    endsAt: 0,
    hold: (item) => socket.emit('round:hold', { item }),
    place: (cell) => socket.emit('round:place', { cell }),
    remove: () => socket.emit('round:remove'),
    setDone: (isDone) => socket.emit('round:done', { isDone }),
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
  const myId = useMyId()
  const entry = Object.entries(heldBy).find(([, holder]) => holder === myId)
  return (entry?.[0] as ItemId | undefined) ?? null
}
