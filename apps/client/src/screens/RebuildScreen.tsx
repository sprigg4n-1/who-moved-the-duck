import { Button } from '../components/Button'
import { Flash } from '../components/Flash'
import { ItemTray } from '../components/ItemTray'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'
import { BuildScene } from '../room/BuildScene'
import { RoomCanvas } from '../room/RoomCanvas'
import type { Side } from '../room/sides'
import { useRound } from '../stores/round'

export function RebuildScreen({ side, endsAt }: { side: Side; endsAt: number }) {
  const finishRebuild = useRound((state) => state.finishRebuild)
  return (
    <main className="flex h-dvh flex-col">
      <Flash kind="out" />
      <header className="flex items-center justify-between px-3 pt-3">
        <Timer endsAt={endsAt} />
        <Button onClick={finishRebuild}>{texts.rebuild.done}</Button>
      </header>
      <div className="min-h-0 flex-1">
        <RoomCanvas side={side}>
          <BuildScene />
        </RoomCanvas>
      </div>
      <ItemTray />
    </main>
  )
}
