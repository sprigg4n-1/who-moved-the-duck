import {
  getCorrectItems,
  getWinner,
  ITEM_IDS,
  type ItemId,
  type RoomState,
  type RoundState,
} from '@duck/shared'
import { type ReactNode, useEffect, useState } from 'react'
import { Button } from '../components/Button'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene, type Verdict } from '../room/StillScene'
import { useRoom } from '../stores/room'
import { useRoute } from '../stores/route'

const STEP_TIME = 1300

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

function Actions({ room, myId }: { room: RoomState; myId: string }) {
  const { start, returnToLobby } = useRoom()
  const goHome = useRoute((state) => state.goHome)
  const onlineCount = room.players.filter((player) => player.isOnline).length
  const isHost = room.hostId === myId

  return (
    <>
      {!isHost && <p>{texts.reveal.waitingForHost}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {isHost && (
          <>
            <Button disabled={onlineCount < room.minPlayers} onClick={start}>
              {texts.reveal.again}
            </Button>
            <Button look="plain" onClick={returnToLobby}>
              {texts.reveal.toLobby}
            </Button>
          </>
        )}
        <Button look="plain" onClick={goHome}>
          {texts.leave}
        </Button>
      </div>
    </>
  )
}

type Props = {
  room: RoomState
  myId: string
  round: Extract<RoundState, { phase: 'reveal' }>
}

/**
 * Кроки розв'язки: 0 - видно лише кімнату команди, 1 - з'являється справжня,
 * далі предмети перевіряються по одному, а останній крок показує підсумок.
 */
export function RevealScreen({ room, myId, round }: Props) {
  const { placed, actual, movedBy, side } = round
  const [step, setStep] = useState(0)

  const items = ITEM_IDS.filter((id) => placed[id])
  const correct = getCorrectItems(placed, actual)
  const lastStep = items.length + 2
  const isOver = step === lastStep

  useEffect(() => {
    if (isOver) return
    const timer = setTimeout(() => setStep(step + 1), STEP_TIME)
    return () => clearTimeout(timer)
  }, [step, isOver])

  const checked = items.slice(0, Math.max(0, step - 1))
  const verdicts: Partial<Record<ItemId, Verdict>> = {}
  for (const id of checked) verdicts[id] = correct.includes(id) ? 'correct' : 'wrong'

  const count = checked.filter((id) => correct.includes(id)).length
  const winner = getWinner({ correctCount: correct.length, thiefCaught: false })

  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper">
      <div className="flex min-h-0 flex-1 landscape:flex-row portrait:flex-col">
        <Picture label={texts.reveal.yours} isShown>
          <RoomCanvas side={side}>
            <StillScene placement={placed} verdicts={verdicts} movedBy={movedBy} />
          </RoomCanvas>
        </Picture>
        <Picture label={texts.reveal.actual} isShown={step > 0}>
          <RoomCanvas side={side}>
            <StillScene placement={actual} />
          </RoomCanvas>
        </Picture>
      </div>
      <footer
        aria-live="polite"
        className="flex min-h-36 flex-col items-center justify-center gap-2 px-4 pb-4"
      >
        {isOver && (
          <p className="text-3xl font-bold">
            {winner === 'team' ? texts.reveal.teamWins : texts.reveal.thiefWins}
          </p>
        )}
        <p className="text-xl tabular-nums">
          {texts.reveal.correct(count, Object.keys(actual).length)}
        </p>
        {isOver && <Actions room={room} myId={myId} />}
      </footer>
    </main>
  )
}
