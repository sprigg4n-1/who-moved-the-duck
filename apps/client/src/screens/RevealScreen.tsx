import {
  getCorrectItems,
  ITEM_IDS,
  type ItemId,
  type RoomState,
  type RoundState,
  type Trick,
} from '@duck/shared'
import { type ReactNode, useEffect, useState } from 'react'
import { play } from '../audio/player'
import { Button } from '../components/Button'
import { Stamp } from '../components/Stamp'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene, type Verdict } from '../room/StillScene'
import { useRoom } from '../stores/room'
import { useRound } from '../stores/round'
import { useRoute } from '../stores/route'
import { Suspects } from './Suspects'

const STEP_TIME = 1300

/** На телефоні, поверненому набік, три кнопки мають стати в один рядок. */
const COMPACT = 'short:px-3! short:text-base!'

function Picture({ label, isShown, children }: { label: string; isShown: boolean; children: ReactNode }) {
  return (
    <figure
      className={`flex min-h-0 min-w-0 flex-1 flex-col transition-opacity duration-700 ${isShown ? '' : 'opacity-0'}`}
    >
      <figcaption className="pt-2 text-lg">{label}</figcaption>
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

function getTitle({ winner }: Reveal): string {
  if (winner === null) return texts.reveal.thiefLeft
  return winner === 'team' ? texts.reveal.teamWins : texts.reveal.thiefWins
}

function describeTrick(trick: Trick): string {
  const t = texts.reveal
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
      return isHidden ? t.hidden(name) : t.moved(name)
    }
  }
}

/**
 * Кроки розв'язки: 0 - видно лише кімнату команди, 1 - з'являється справжня, далі
 * предмети перевіряються по одному, потім голоси, злодій без маски і підсумок.
 */
export function RevealScreen({ room, myId, round }: { room: RoomState; myId: string; round: Reveal }) {
  const { placed, actual, movedBy, side, players, votes, thiefId, trick } = round
  const skip = useRound((state) => state.skip)
  const [playedStep, setPlayedStep] = useState(0)

  const items = ITEM_IDS.filter((id) => placed[id])
  const correct = getCorrectItems(placed, actual)
  const votesStep = items.length + 2
  const unmaskStep = votesStep + 1
  const lastStep = unmaskStep + 1

  // Без злодія перевіряти нічого: одразу показуємо, чим усе скінчилося.
  const step = round.isSkipped || round.winner === null ? lastStep : playedStep
  const isOver = step === lastStep
  const isHost = room.hostId === myId

  useEffect(() => {
    if (isOver) return
    const timer = setTimeout(() => setPlayedStep(step + 1), STEP_TIME)
    return () => clearTimeout(timer)
  }, [step, isOver])

  // Звук належить саме цьому кроку, тому решта даних раунду повторити його не має.
  const checkedNow = items[step - 2]
  const isLastCorrect = checkedNow !== undefined && correct.includes(checkedNow)
  const { winner } = round
  useEffect(() => {
    if (step === lastStep) play(winner === 'team' ? 'teamWins' : 'thiefWins')
    else if (step === votesStep) play('drumroll')
    else if (step > 1 && step < votesStep) play(isLastCorrect ? 'correct' : 'wrong')
  }, [step, votesStep, lastStep, isLastCorrect, winner])

  const checked = items.slice(0, Math.max(0, step - 1))
  const verdicts: Partial<Record<ItemId, Verdict>> = {}
  for (const id of checked) verdicts[id] = correct.includes(id) ? 'correct' : 'wrong'
  const count = checked.filter((id) => correct.includes(id)).length

  return (
    <main className="flex h-dvh flex-col short:flex-row bg-night text-center text-paper">
      <div className="flex min-h-0 min-w-0 flex-1 tall:flex-col">
        <Picture label={texts.reveal.yours} isShown>
          <RoomCanvas side={side}>
            <StillScene startsOpen placement={placed} verdicts={verdicts} movedBy={movedBy} />
          </RoomCanvas>
        </Picture>
        <Picture label={texts.reveal.actual} isShown={step > 0}>
          <RoomCanvas side={side}>
            <StillScene startsOpen placement={actual} />
          </RoomCanvas>
        </Picture>
      </div>
      <footer className="flex min-h-64 flex-col items-center justify-end gap-3 px-3 pb-4 short:min-h-0 short:w-80 short:justify-center short:gap-2 short:py-2">
        <div aria-live="polite">
          {isOver && (
            <p className="mb-2 short:mb-1">
              <Stamp className="-rotate-3 border-4 bg-paper px-4 py-1 font-display text-xl text-balance sm:text-3xl short:px-3 short:py-0.5 short:text-base">
                {getTitle(round)}
              </Stamp>
            </p>
          )}
          <p className="text-xl tabular-nums">
            {texts.reveal.correct(count, Object.keys(actual).length)}
          </p>
          {isOver && trick && <p>{describeTrick(trick)}</p>}
        </div>
        {step >= votesStep && (
          <Suspects
            players={players}
            votes={votes}
            thiefId={thiefId}
            isUnmasked={step >= unmaskStep}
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
