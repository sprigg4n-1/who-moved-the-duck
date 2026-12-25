import { PLACES, SOLO_LIVES, SOLO_PLAYER_ID, type SoloResult, type SoloState } from '@duck/shared'
import { useEffect } from 'react'
import { play } from '../audio/player'
import { Button } from '../components/Button'
import { FeedbackLink } from '../components/Feedback'
import { describeTrick } from '../components/describeTrick'
import { GameMenu } from '../components/GameMenu'
import { Interlude } from '../components/Interlude'
import { Picture } from '../components/Picture'
import { Stamp } from '../components/Stamp'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene, type Verdict } from '../room/StillScene'
import { useRound } from '../stores/round'
import { useRoute } from '../stores/route'
import { useSolo, useSoloBest } from '../stores/solo'
import { DarkScreen } from './DarkScreen'
import { LookScreen } from './LookScreen'
import { RebuildScreen } from './RebuildScreen'

/** Рівень, серця й рахунок. */
function SoloInfo({ solo, className = '' }: { solo: SoloState; className?: string }) {
  const t = texts.solo
  return (
    <p className={`flex flex-wrap items-center justify-center gap-x-3 font-bold ${className}`}>
      <span>{t.level(solo.level)}</span>
      <span role="img" aria-label={t.lives(solo.lives, SOLO_LIVES)} className="text-xl tracking-widest text-thread">
        {'♥'.repeat(solo.lives)}
        <span className="opacity-35">{'♥'.repeat(SOLO_LIVES - solo.lives)}</span>
      </span>
      <span>{t.score(solo.score)}</span>
    </p>
  )
}

function Result({ solo, result }: { solo: SoloState; result: SoloResult }) {
  const t = texts.solo
  const { next, start, isRecord } = useSolo()
  const best = useSoloBest()
  const goHome = useRoute((state) => state.goHome)
  const { placeId, placed, actual, correct, trick, isPassed } = result
  const { isOver } = solo

  useEffect(() => {
    if (isOver) play('thiefWins')
    else play(isPassed ? 'correct' : 'wrong')
  }, [isOver, isPassed])

  const verdicts: Partial<Record<keyof typeof placed, Verdict>> = {}
  for (const id of Object.keys(placed) as (keyof typeof placed)[]) {
    verdicts[id] = correct.includes(id) ? 'correct' : 'wrong'
  }
  let title = t.failed
  if (isOver) title = t.over
  else if (isPassed) title = t.passed

  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper short:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 tall:flex-col">
        <Picture label={texts.reveal.yours} isShown>
          <RoomCanvas placeId={placeId} side="south">
            <StillScene startsOpen placement={placed} verdicts={verdicts} />
          </RoomCanvas>
        </Picture>
        <Picture label={texts.reveal.actual} isShown>
          <RoomCanvas placeId={placeId} side="south">
            <StillScene startsOpen placement={actual} />
          </RoomCanvas>
        </Picture>
      </div>
      <footer className="flex flex-col items-center justify-end gap-3 px-3 pt-2 pb-4 short:w-80 short:justify-center short:gap-2 short:py-1">
        <div aria-live="polite" className="paper tape relative -rotate-1 px-4 pt-3 pb-2 text-ink short:px-3 short:pt-2 short:pb-1">
          <p className="mb-2 short:mb-1">
            <Stamp className="-rotate-3 border-4 bg-paper px-4 py-1 font-display text-xl sm:text-3xl short:px-3 short:py-0.5 short:text-base">
              {title}
            </Stamp>
          </p>
          <p className="font-hand text-2xl leading-none font-bold text-stamp short:text-xl">
            {texts.reveal.correct(correct.length, Object.keys(actual).length)}
          </p>
          <p className="mt-1 text-sm">{describeTrick(trick, PLACES[placeId])}</p>
          <SoloInfo solo={solo} className="mt-1 text-sm" />
          {isOver && (
            <p className="font-hand text-2xl leading-none font-bold short:text-xl">
              {isRecord ? t.newRecord : t.best(best)}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          {isOver ? (
            <Button onClick={start}>{t.again}</Button>
          ) : (
            <Button onClick={next}>{t.next}</Button>
          )}
          <Button look="plain" onClick={goHome}>
            {texts.toHome}
          </Button>
          {isOver && <FeedbackLink className="basis-full" />}
        </div>
      </footer>
    </main>
  )
}

/** Гра самому за адресою /solo. Раунд показують ті самі екрани, що й у грі з друзями. */
export function SoloScreen() {
  const { solo, isLost, start, pause, resume } = useSolo()
  const { round, endsAt } = useRound()
  const goHome = useRoute((state) => state.goHome)
  const t = texts.solo

  if (isLost || !solo) {
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-4 bg-night p-4 text-center text-paper">
        <p role={isLost ? 'alert' : 'status'} className="text-2xl font-bold text-balance">
          {isLost ? t.lost : t.loading}
        </p>
        {isLost && <Button onClick={start}>{t.restart}</Button>}
        <Button look="plain" onClick={goHome}>
          {texts.toHome}
        </Button>
      </main>
    )
  }
  if (solo.result) return <Result solo={solo} result={solo.result} />

  const info = <SoloInfo solo={solo} />
  const menu = (time: number | null) => <GameMenu endsAt={time} hasChat={false} leaveWarning={t.leaveWarning} pause={{ onPause: pause, onResume: resume }} />
  switch (round?.phase) {
    case 'look':
      return (
        <>
          <LookScreen round={round} endsAt={endsAt} solo={info} />
          {menu(endsAt)}
        </>
      )
    case 'dark':
      return (
        <>
          <DarkScreen round={round} />
          {menu(null)}
          <Interlude key="dark" phase="dark" note={texts.interlude.soloDark} />
        </>
      )
    case 'rebuild':
      return (
        <>
          <RebuildScreen room={null} myId={SOLO_PLAYER_ID} round={round} endsAt={endsAt} solo={info} />
          {menu(endsAt)}
          <Interlude key="rebuild" phase="rebuild" />
        </>
      )
    default:
      return null
  }
}
