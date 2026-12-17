import { type Cell, isFree, isInReach, type ItemId, type RoundState } from '@duck/shared'
import { useState } from 'react'
import { Button } from '../components/Button'
import { Flash } from '../components/Flash'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'
import { LookScene } from '../room/LookScene'
import { RoomCanvas } from '../room/RoomCanvas'
import { MAX_NOTES, useNotes } from '../stores/notes'
import { useRound } from '../stores/round'

type Look = Extract<RoundState, { phase: 'look' }>

function getHint({ light, trick }: Look, picked: ItemId | null): string {
  if (light === 'after') return texts.look.changed
  if (trick === 'open') return picked ? texts.look.pickCell : texts.look.pickTrick
  if (trick === 'planned') return texts.look.planned
  if (trick === 'missed') return texts.look.missed
  return texts.look.note(MAX_NOTES)
}

export function LookScreen({ round, endsAt }: { round: Look; endsAt: number }) {
  const { visible, side, light, trick } = round
  const playTrick = useRound((state) => state.playTrick)
  const { notes, toggle } = useNotes()
  const [picked, setPicked] = useState<ItemId | null>(null)

  const isDark = light === 'dark'
  const isPlanning = trick === 'open' || trick === 'planned'
  const myPick = isPlanning ? picked : null

  const tapItem = (item: ItemId) => {
    if (!isPlanning) return toggle(item)
    const cell = visible[item]
    if (cell && isInReach(side, cell)) setPicked(item === picked ? null : item)
  }

  const tapCell = (cell: Cell) => {
    if (!isPlanning || !isInReach(side, cell) || !isFree(visible, cell)) return
    playTrick(myPick, cell)
    setPicked(null)
  }

  const take = () => {
    playTrick(myPick, null)
    setPicked(null)
  }

  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper">
      <Flash kind="in" />
      <header className="pt-4">
        <Timer endsAt={endsAt} />
      </header>
      <div className="min-h-0 flex-1">
        <RoomCanvas side={side} onlyOwnSide>
          <LookScene
            placement={visible}
            side={side}
            outlined={isPlanning ? (myPick ? [myPick] : []) : notes}
            showCells={myPick !== null}
            onItemTap={tapItem}
            onCellTap={tapCell}
          />
        </RoomCanvas>
      </div>
      <footer className="flex min-h-40 flex-col items-center justify-end gap-1 px-3 pb-4 short:min-h-30 short:pb-2">
        {myPick && <Button onClick={take}>{texts.look.take(texts.items[myPick])}</Button>}
        <p aria-live="polite" className="text-balance">
          {getHint(round, myPick)}
        </p>
        <p className="text-lg font-bold">{texts.look.side(side)}</p>
      </footer>
      {/* Гасне миттєво, щоб ніхто не побачив саму зміну, а вмикається плавно. */}
      <div
        role="status"
        className={`fixed inset-0 z-20 flex items-center justify-center bg-night p-4 text-2xl font-bold ${isDark ? '' : 'pointer-events-none opacity-0 transition-opacity duration-500'}`}
      >
        {isDark && texts.look.dark}
      </div>
    </main>
  )
}
