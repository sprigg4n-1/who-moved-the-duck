import type { Placement } from '@duck/shared'
import { Flash } from '../components/Flash'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import type { Side } from '../room/sides'
import { StillScene } from '../room/StillScene'

type Props = { actual: Placement; side: Side; endsAt: number }

export function LookScreen({ actual, side, endsAt }: Props) {
  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper">
      <Flash kind="in" />
      <header className="pt-4">
        <Timer endsAt={endsAt} />
      </header>
      <div className="min-h-0 flex-1">
        <RoomCanvas side={side} onlyOwnSide>
          <StillScene placement={actual} />
        </RoomCanvas>
      </div>
      <footer className="pb-6 text-lg">{texts.look.side(side)}</footer>
    </main>
  )
}
