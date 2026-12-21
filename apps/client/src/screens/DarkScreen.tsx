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
import { RoomCanvas } from '../room/RoomCanvas'
import { ThiefScene } from '../room/ThiefScene'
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

const STEPS = 6
const STEP_MS = 450

/** Решта чекає: у темряві по черзі проступають сліди, що крадуться кімнатою. */
function Waiting() {
  const t = texts.dark
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 px-4 pb-10">
      <ol aria-hidden className="flex -rotate-12 items-end gap-4 short:gap-3">
        {Array.from({ length: STEPS }, (_, step) => (
          <li
            key={step}
            style={{ animationDelay: `${step * STEP_MS}ms`, animationDuration: `${STEPS * STEP_MS}ms` }}
            className={`opacity-60 motion-safe:animate-tiptoe ${step % 2 ? 'mb-6' : ''}`}
          >
            <PrintIcon print="big" isDecorative className="size-10 rotate-90 fill-paper short:size-8" />
          </li>
        ))}
      </ol>
      <div className="max-w-sm text-balance">
        <p className="font-hand text-4xl text-sticker short:text-3xl">{t.hush}</p>
        <p className="mt-2 opacity-80">{t.wait}</p>
      </div>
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
      {round.thiefTurn ? <ThiefTurn place={place} side={round.side} turn={round.thiefTurn} /> : <Waiting />}
    </main>
  )
}
