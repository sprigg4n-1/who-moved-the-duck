import {
  ITEM_IDS,
  type ItemId,
  type PastRound,
  type Place,
  PLACES,
  type RoomState,
  type RoundState,
  type Trick,
} from '@duck/shared'
import { type ReactNode, useEffect, useState } from 'react'
import { play } from '../audio/player'
import { Button } from '../components/Button'
import { describeCheck } from '../components/describeCheck'
import { Stamp } from '../components/Stamp'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene, type Verdict } from '../room/StillScene'
import { useRoom } from '../stores/room'
import { useRound } from '../stores/round'
import { useRoute } from '../stores/route'
import { Suspects } from './Suspects'

const STEP_TIME = 1300
/** Предмети перевіряємо швидше: раундів може бути три. */
const CHECK_TIME = 700

/** На телефоні три кнопки мають стати в один рядок. */
const COMPACT = 'max-sm:px-3! max-sm:text-base! short:px-3! short:min-h-10! short:text-base!'

type PictureProps = { label: string; isShown: boolean; captionClass?: string; children: ReactNode }

function Picture({ label, isShown, captionClass = '', children }: PictureProps) {
  return (
    <figure
      className={`flex min-h-0 min-w-0 flex-1 flex-col transition-opacity duration-700 ${isShown ? '' : 'opacity-0'}`}
    >
      <figcaption className={`pt-2 text-lg ${captionClass}`}>{label}</figcaption>
      <div className="min-h-0 flex-1">{children}</div>
    </figure>
  )
}

function Actions({ room, isHost }: { room: RoomState; isHost: boolean }) {
  const { start, returnToLobby } = useRoom()
  const goHome = useRoute((state) => state.goHome)
  const onlineCount = room.players.filter((player) => player.isOnline).length

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      {isHost ? (
        <>
          <Button disabled={onlineCount < room.minPlayers} onClick={start} className={COMPACT}>
            {texts.reveal.again}
          </Button>
          <Button look="plain" onClick={returnToLobby} className={COMPACT}>
            {texts.reveal.toLobby}
          </Button>
        </>
      ) : (
        <p>{texts.reveal.waitingForHost}</p>
      )}
      <Button look="plain" onClick={goHome} className={COMPACT}>
        {texts.leave}
      </Button>
    </div>
  )
}

type Reveal = Extract<RoundState, { phase: 'reveal' }>

function getTitle({ winner, isCaught }: Reveal): string {
  if (winner === null) return texts.reveal.thiefLeft
  if (isCaught) return texts.reveal.teamWins
  return winner === 'team' ? texts.reveal.roomsRestored : texts.reveal.thiefWins
}

function describeTrick(trick: Trick | null, { cabinet }: Place): string {
  const t = texts.reveal
  if (!trick) return t.untouched
  switch (trick.kind) {
    case 'bluff':
      return t.bluffed
    case 'print':
      return t.framed
    case 'swap':
      return t.swapped(texts.items[trick.items[0]], texts.items[trick.items[1]])
    case 'change': {
      const name = texts.items[trick.item]
      if (!trick.from) return t.added(name)
      if (!trick.to) return t.taken(name)
      const isHidden = trick.to.shelf !== undefined && trick.from.shelf === undefined
      if (!isHidden) return t.moved(name)
      return cabinet.hasDoors ? t.hidden(name) : t.shelved(name)
    }
  }
}

type Step = {
  kind: 'rooms' | 'check' | 'votes' | 'unmask' | 'over'
  /** Номер раунду, який видно на цьому кроці, починаючи з 0. */
  round: number
  /** Скільки предметів цього раунду вже перевірено. */
  checked: number
}

const getPlacedItems = ({ placed }: PastRound) => ITEM_IDS.filter((id) => placed[id])

/**
 * Кроки розв'язки: у кожному раунді з'являються кімнати й предмети перевіряються по
 * одному, потім голоси останнього раунду, злодій без маски і підсумок.
 */
function getSteps(rounds: PastRound[]): Step[] {
  const last = { round: rounds.length - 1, checked: ITEM_IDS.length }
  return [
    ...rounds.flatMap((past, round): Step[] => [
      { kind: 'rooms', round, checked: 0 },
      ...getPlacedItems(past).map((_, i): Step => ({ kind: 'check', round, checked: i + 1 })),
    ]),
    { kind: 'votes', ...last },
    { kind: 'unmask', ...last },
    { kind: 'over', ...last },
  ]
}

type TabsProps = { rounds: PastRound[]; selected: number; onSelect: (round: number) => void }

/** Бали кожного раунду, вони ж перемикають кімнати. */
function RoundTabs({ rounds, selected, onSelect }: TabsProps) {
  const t = texts.reveal
  return (
    <div className="flex justify-center gap-1">
      {rounds.map(({ correct, actual }, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={index === selected}
          onClick={() => onSelect(index)}
          className="cursor-pointer rounded-lg border-2 border-paper/40 px-1.5 py-1 text-sm whitespace-nowrap tabular-nums short:py-0.5 aria-pressed:border-sticker aria-pressed:bg-sticker aria-pressed:text-ink"
        >
          {t.score(index + 1, correct.length, Object.keys(actual).length)}
        </button>
      ))}
    </div>
  )
}

export function RevealScreen({ room, myId, round }: { room: RoomState; myId: string; round: Reveal }) {
  const { rounds, side, players, thiefId, total, winner } = round
  const skip = useRound((state) => state.skip)
  const [played, setPlayed] = useState(0)
  const [selected, setSelected] = useState(rounds.length - 1)

  const steps = getSteps(rounds)
  // Без злодія перевіряти нічого: одразу показуємо, чим усе скінчилося.
  const index = round.isSkipped || winner === null ? steps.length - 1 : played
  const step = steps[index]
  const { kind } = step
  const isOver = kind === 'over'
  const isHost = room.hostId === myId

  const shown = isOver ? selected : step.round
  const { placeId, placed, actual, movedBy, correct, trick, votes } = rounds[shown]
  const checked = getPlacedItems(rounds[shown]).slice(0, step.checked)
  const shownChecks = round.checks.filter((check) => check.round === shown + 1)

  useEffect(() => {
    if (isOver) return
    const time = kind === 'check' ? CHECK_TIME : STEP_TIME
    const timer = setTimeout(() => setPlayed(index + 1), time)
    return () => clearTimeout(timer)
  }, [index, kind, isOver])

  // Звук належить саме цьому кроку, тому решта даних гри повторити його не має.
  const checkedNow = checked.at(-1)
  const isLastCorrect =
    kind === 'check' && checkedNow !== undefined && correct.includes(checkedNow)
  useEffect(() => {
    if (kind === 'over') play(winner === 'team' ? 'teamWins' : 'thiefWins')
    else if (kind === 'votes') play('drumroll')
    else if (kind === 'check') play(isLastCorrect ? 'correct' : 'wrong')
  }, [index, kind, isLastCorrect, winner])

  const verdicts: Partial<Record<ItemId, Verdict>> = {}
  for (const id of checked) verdicts[id] = correct.includes(id) ? 'correct' : 'wrong'
  const count = checked.filter((id) => correct.includes(id)).length
  const hasTabs = isOver && rounds.length > 1

  return (
    <main className="flex h-dvh flex-col short:flex-row bg-night text-center text-paper">
      <div className="flex min-h-0 min-w-0 flex-1 tall:flex-col">
        <Picture label={texts.reveal.yours} isShown>
          <RoomCanvas placeId={placeId} side={side}>
            <StillScene
              key={shown}
              startsOpen
              placement={placed}
              verdicts={verdicts}
              movedBy={movedBy}
            />
          </RoomCanvas>
        </Picture>
        {/* Праворуч згори - кнопки чату й меню: підпис не має ховатися під ними. */}
        <Picture label={texts.reveal.actual} isShown={index > 0} captionClass="pr-26 short:pr-0 tall:pr-0">
          <RoomCanvas placeId={placeId} side={side}>
            <StillScene key={shown} startsOpen placement={actual} />
          </RoomCanvas>
        </Picture>
      </div>
      <footer className="flex min-h-64 flex-col items-center justify-end gap-3 px-3 pb-4 short:min-h-0 short:w-80 short:justify-center short:gap-1.5 short:py-1">
        {/* Наприкінці підсумок - аркуш справи з печаткою. */}
        <div
          aria-live="polite"
          className={isOver ? 'paper tape relative -rotate-1 px-4 pt-3 pb-2 text-ink short:px-3 short:pt-2 short:pb-1' : ''}
        >
          {isOver && (
            <p className="mb-2 short:mb-1">
              <Stamp className="-rotate-3 border-4 bg-paper px-4 py-1 font-display text-xl text-balance sm:text-3xl short:px-3 short:py-0.5 short:text-base">
                {getTitle(round)}
              </Stamp>
            </p>
          )}
          {hasTabs && winner && (
            <p className="font-hand text-2xl leading-none font-bold text-stamp short:text-xl">
              {round.isCaught
                ? texts.reveal.total(total.correct, total.possible)
                : texts.reveal.totalOf(total.correct, total.possible, total.needed)}
            </p>
          )}
          {!isOver && rounds.length > 1 && (
            <p className="text-lg font-bold text-sticker">{texts.reveal.round(shown + 1)}</p>
          )}
          {!hasTabs && (
            <p className={`text-xl tabular-nums ${isOver ? 'font-hand text-2xl leading-none font-bold text-stamp' : ''}`}>
              {texts.reveal.correct(count, Object.keys(actual).length)}
            </p>
          )}
          {isOver && <p className="mt-1 text-sm">{describeTrick(trick, PLACES[placeId])}</p>}
          {isOver && shownChecks.length > 0 && (
            <p className="text-sm text-stamp">
              {texts.detective.revealed(shownChecks.flatMap(describeCheck).join(', '))}
            </p>
          )}
        </div>
        {hasTabs && <RoundTabs rounds={rounds} selected={shown} onSelect={setSelected} />}
        {(kind === 'votes' || kind === 'unmask' || isOver) && (
          <Suspects
            players={players}
            votes={votes}
            thiefId={thiefId}
            isUnmasked={kind !== 'votes'}
          />
        )}
        {isOver && <Actions room={room} isHost={isHost} />}
        {!isOver && isHost && (
          <Button look="plain" onClick={skip}>
            {texts.reveal.skip}
          </Button>
        )}
      </footer>
    </main>
  )
}
