import type { RoomState } from '@duck/shared'
import { Button } from '../components/Button'
import { texts } from '../i18n'
import { useRoute } from '../stores/route'
import { useRound } from '../stores/round'
import { LookScreen } from './LookScreen'
import { RebuildScreen } from './RebuildScreen'
import { RevealScreen } from './RevealScreen'

export function GameScreen({ room, myId }: { room: RoomState; myId: string }) {
  const { round, endsAt } = useRound()
  const goHome = useRoute((state) => state.goHome)

  switch (round?.phase) {
    case 'look':
      return <LookScreen visible={round.visible} side={round.side} endsAt={endsAt} />
    case 'rebuild':
      return <RebuildScreen room={room} myId={myId} round={round} endsAt={endsAt} />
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
