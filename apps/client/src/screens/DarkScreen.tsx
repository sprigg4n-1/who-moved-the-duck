import { type Cell, isFree, isInReach, ITEM_IDS, type ItemId, type RoundState } from '@duck/shared'
import { useState } from 'react'
import { Button } from '../components/Button'
import { texts } from '../i18n'
import { getItemIcons } from '../items/icons'
import { RoomCanvas } from '../room/RoomCanvas'
import { ThiefScene } from '../room/ThiefScene'
import { useNotes } from '../stores/notes'
import { useRound } from '../stores/round'

type Dark = Extract<RoundState, { phase: 'dark' }>

const t = texts.dark

function getHint(hasChanged: boolean, picked: ItemId | null): string {
  if (hasChanged) return t.changed
  return picked ? t.pickCell : t.pickTrick
}

/** Злодій сам у кімнаті: бачить її всю і може зробити одну зміну. */
function ThiefTurn({ side, turn }: { side: Dark['side']; turn: NonNullable<Dark['thiefTurn']> }) {
  const { room, hasChanged } = turn
  const { playTrick, cancelTrick, finishTrick } = useRound()
  const [picked, setPicked] = useState<ItemId | null>(null)

  const change = (cell: Cell | null) => {
    playTrick(picked, cell)
    setPicked(null)
  }

  const tapItem = (item: ItemId) => {
    const cell = room[item]
    if (!hasChanged && cell && isInReach(side, cell)) setPicked(item === picked ? null : item)
  }

  const tapCell = (cell: Cell) => {
    if (!hasChanged && isInReach(side, cell) && isFree(room, cell)) change(cell)
  }

  return (
    <>
      <div className="min-h-0 flex-1">
        <RoomCanvas side={side} isFacingSide>
          <ThiefScene
            placement={room}
            side={side}
            outlined={picked ? [picked] : []}
            showCells={!hasChanged}
            onItemTap={tapItem}
            onCellTap={tapCell}
          />
        </RoomCanvas>
      </div>
      <footer className="flex min-h-40 flex-col items-center justify-end gap-3 px-3 pb-4 short:min-h-0 short:gap-2 short:pb-3">
        <p aria-live="polite" className="text-balance">
          {getHint(hasChanged, picked)}
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {picked && <Button onClick={() => change(null)}>{t.take(texts.items[picked])}</Button>}
          {hasChanged && (
            <Button look="plain" onClick={cancelTrick} className="px-4!">
              {t.cancel}
            </Button>
          )}
          {!picked && (
            <Button look={hasChanged ? 'main' : 'plain'} onClick={finishTrick} className="px-4!">
              {hasChanged ? t.finish : t.changeNothing}
            </Button>
          )}
        </div>
      </footer>
    </>
  )
}

/**
 * Свідки тим часом позначають, що запам'ятали. Позначки допоможуть їм самим, а
 * ще в екран тицяють усі, і злодія не видно збоку.
 */
function WitnessNotes() {
  const { notes, toggle } = useNotes()
  const icons = getItemIcons()
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
      <p className="mx-auto mb-3 max-w-md text-balance">{t.note}</p>
      <ul className="mx-auto grid max-w-2xl grid-cols-4 gap-2 sm:grid-cols-7">
        {ITEM_IDS.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={notes.includes(id)}
              onClick={() => toggle(id)}
              className="flex w-full cursor-pointer flex-col items-center rounded-lg border-3 border-transparent bg-paper pb-1 text-ink aria-pressed:border-thread aria-pressed:bg-sticker"
            >
              <img src={icons[id]} alt="" draggable={false} className="size-14" />
              <span className="max-w-full truncate text-sm">{texts.items[id]}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Світло згасло: злодій у кімнаті, решта чекає. Часу на екрані немає. */
export function DarkScreen({ round }: { round: Dark }) {
  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper">
      <h1 className="px-16 pt-5 pb-2 text-2xl font-bold short:pt-4">{t.title}</h1>
      {round.thiefTurn ? <ThiefTurn side={round.side} turn={round.thiefTurn} /> : <WitnessNotes />}
    </main>
  )
}
