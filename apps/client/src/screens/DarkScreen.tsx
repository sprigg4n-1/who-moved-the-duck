import {
  type Cell,
  getShelfCells,
  isFloor,
  isFree,
  isInReach,
  type ItemId,
  type Place,
  PLACES,
  type Print,
  type RoundState,
  type TrickRequest,
} from '@duck/shared'
import { useState } from 'react'
import { Button } from '../components/Button'
import { PrintIcon } from '../footprints/PrintIcon'
import { texts } from '../i18n'
import { getItemIcons } from '../items/icons'
import { RoomCanvas } from '../room/RoomCanvas'
import { ThiefScene } from '../room/ThiefScene'
import { useNotes } from '../stores/notes'
import { useRound } from '../stores/round'

type Dark = Extract<RoundState, { phase: 'dark' }>

type ThiefProps = { place: Place; side: Dark['side']; turn: NonNullable<Dark['thiefTurn']> }

/** Злодій сам у кімнаті: бачить її всю і може зробити щось одне. */
function ThiefTurn({ place, side, turn }: ThiefProps) {
  const t = texts.dark
  const { room, footprint, trick, fakePrints } = turn
  const { playTrick, cancelTrick, finishTrick } = useRound()
  const [picked, setPicked] = useState<ItemId | null>(null)
  const [fakePrint, setFakePrint] = useState<Print | null>(null)

  const act = (request: TrickRequest) => {
    playTrick(request)
    setPicked(null)
    setFakePrint(null)
  }

  const tapItem = (item: ItemId) => {
    const cell = room[item]
    if (trick || fakePrint || !cell || !isInReach(side, cell)) return
    if (!picked) setPicked(item)
    else if (picked === item) setPicked(null)
    else act({ kind: 'swap', items: [picked, item] })
  }

  const tapCell = (cell: Cell) => {
    if (trick || !isInReach(side, cell) || !isFree(room, cell)) return
    if (!fakePrint) act({ kind: 'change', item: picked, cell })
    else if (isFloor(place, cell)) act({ kind: 'print', print: fakePrint, cell })
  }

  let hint = t.pickTrick
  const shelves = getShelfCells(place)
  const reachable = shelves.filter((cell) => isInReach(side, cell)).length
  let shelfReach: keyof typeof t.shelves = 'some'
  if (reachable === 0) shelfReach = 'none'
  else if (reachable === shelves.length) shelfReach = 'all'
  if (trick) hint = trick.kind === 'bluff' ? t.bluffReady : t.changed
  else if (fakePrint) hint = t.pickPrintCell
  else if (picked) hint = t.pickCell

  let cells: 'none' | 'all' | 'floor' = 'all'
  if (trick) cells = 'none'
  else if (fakePrint) cells = 'floor'

  return (
    <>
      <div className="min-h-0 flex-1">
        <RoomCanvas placeId={place.id} side={side} isFacingSide>
          <ThiefScene
            placement={room}
            side={side}
            outlined={picked ? [picked] : []}
            footprint={footprint}
            cells={cells}
            onItemTap={tapItem}
            onCellTap={tapCell}
          />
        </RoomCanvas>
      </div>
      <footer className="flex min-h-56 flex-col items-center justify-end gap-3 px-3 pb-4 short:min-h-0 short:gap-2 short:pb-3">
        <div className="max-w-xl text-balance">
          <p aria-live="polite">{hint}</p>
          {!trick && !fakePrint && <p className="text-sm opacity-80">{t.shelves[shelfReach]}</p>}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {trick && (
            <>
              <Button look="plain" onClick={cancelTrick} className="px-4!">
                {t.cancel}
              </Button>
              <Button onClick={finishTrick} className="px-4!">
                {t.finish}
              </Button>
            </>
          )}
          {!trick && picked && (
            <Button onClick={() => act({ kind: 'change', item: picked, cell: null })}>
              {t.take(texts.items[picked])}
            </Button>
          )}
          {!trick && fakePrint && (
            <Button look="plain" onClick={() => setFakePrint(null)}>
              {t.back}
            </Button>
          )}
          {!trick && !picked && !fakePrint && (
            <>
              {fakePrints.map((print) => (
                <Button
                  key={print}
                  look="plain"
                  onClick={() => setFakePrint(print)}
                  className="flex items-center gap-2 px-4!"
                >
                  {t.leavePrint}
                  <PrintIcon print={print} className="size-6" />
                </Button>
              ))}
              <Button look="plain" onClick={() => act({ kind: 'bluff' })} className="px-4!">
                {t.bluff}
              </Button>
              <Button look="plain" onClick={finishTrick} className="px-4!">
                {t.changeNothing}
              </Button>
            </>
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
function WitnessNotes({ items }: { items: ItemId[] }) {
  const t = texts.dark
  const { notes, toggle } = useNotes()
  const icons = getItemIcons()
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-4">
      <p className="mx-auto mb-3 max-w-md text-balance">{t.note}</p>
      <ul className="mx-auto grid max-w-2xl grid-cols-4 gap-2 sm:grid-cols-7">
        {items.map((id) => (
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
  const t = texts.dark
  const place = PLACES[round.placeId]
  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper">
      <h1 className="pr-30 pl-4 text-left sm:px-30 sm:text-center pt-5 pb-2 text-2xl font-bold short:pt-4">{t.title}</h1>
      {/* Детектив теж позначає: предмети набору він знає, хоч і не знає, де вони стоять. */}
      {round.thiefTurn ? (
        <ThiefTurn place={place} side={round.side} turn={round.thiefTurn} />
      ) : (
        <WitnessNotes items={round.items} />
      )}
    </main>
  )
}
