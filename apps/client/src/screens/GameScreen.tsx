import type { RoomState, RoundState } from '@duck/shared'
import { Button } from '../components/Button'
import { GameMenu } from '../components/GameMenu'
import { Interlude } from '../components/Interlude'
import { texts } from '../i18n'
import { useRoute } from '../stores/route'
import { useRound } from '../stores/round'
import { BreakScreen } from './BreakScreen'
import { DarkScreen } from './DarkScreen'
import { LookScreen } from './LookScreen'
import { RebuildScreen } from './RebuildScreen'
import { RevealScreen } from './RevealScreen'
import { RoleScreen } from './RoleScreen'
import { VoteScreen } from './VoteScreen'

/**
 * Меню є в кожній фазі гри, навіть у 6-секундній ролі: воно ж питає «Вийти з гри?»,
 * коли гравець натискає «Назад» у браузері. Хто чекає на раунд, має кнопку «Вийти» на екрані.
 */
function getMenu(round: RoundState | null, endsAt: number) {
  switch (round?.phase) {
    case 'dark':
      return <GameMenu endsAt={null} />
    case 'role':
    case 'look':
    case 'rebuild':
    case 'vote':
    case 'break':
      return <GameMenu endsAt={endsAt} />
    case 'reveal':
      return <GameMenu endsAt={null} size="size-10" className="top-2 right-2 short:top-auto short:right-auto short:bottom-2 short:left-2" />
    default:
      return null
  }
}

type Props = { room: RoomState; myId: string }

export function GameScreen(props: Props) {
  const { round, endsAt } = useRound()
  return (
    <>
      <Phase {...props} />
      {getMenu(round, endsAt)}
      {/* Погляд без заставки: вона з'їла б його секунди. */}
      {(round?.phase === 'dark' || round?.phase === 'rebuild' || round?.phase === 'vote') && (
        <Interlude key={round.phase} phase={round.phase} />
      )}
    </>
  )
}

function Phase({ room, myId }: Props) {
  const { round, endsAt } = useRound()
  const goHome = useRoute((state) => state.goHome)

  switch (round?.phase) {
    case 'role':
      return <RoleScreen role={round.role} endsAt={endsAt} />
    case 'look':
      return <LookScreen round={round} endsAt={endsAt} />
    case 'dark':
      return <DarkScreen round={round} />
    case 'rebuild':
      return <RebuildScreen room={room} myId={myId} round={round} endsAt={endsAt} />
    case 'vote':
      return <VoteScreen room={room} myId={myId} round={round} endsAt={endsAt} />
    case 'break':
      return <BreakScreen round={round} endsAt={endsAt} />
    case 'reveal':
      return <RevealScreen room={room} myId={myId} round={round} />
    case 'waiting':
      return (
        <main className="flex h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
          <p className="text-2xl font-bold text-balance">{texts.waiting}</p>
          <Button look="plain" onClick={goHome}>
            {texts.leave}
          </Button>
        </main>
      )
    default:
      return null
  }
}
