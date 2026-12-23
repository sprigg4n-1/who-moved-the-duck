import { PLACES, type RoomState, type RoundState } from '@duck/shared'
import type { ReactNode } from 'react'
import { Button } from '../components/Button'
import { CheckPanel } from '../components/Detective'
import { Flash } from '../components/Flash'
import { MenuGap } from '../components/GameMenu'
import { ItemTray } from '../components/ItemTray'
import { PlayersBar } from '../components/PlayersBar'
import { PrintLegend } from '../footprints/PrintLegend'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'
import { BuildScene } from '../room/BuildScene'
import { RoomCanvas } from '../room/RoomCanvas'
import { useKeepHold } from '../stores/keepHold'
import { useMyItem, useRound } from '../stores/round'

type Props = {
  /** null - гра самому: ні інших гравців, ні слідів. */
  room: RoomState | null
  myId: string
  round: Extract<RoundState, { phase: 'rebuild' }>
  endsAt: number
  /** Гра самому: рівень і серця на місці гравців. */
  solo?: ReactNode
}

export function RebuildScreen({ room, myId, round, endsAt, solo }: Props) {
  const setDone = useRound((state) => state.setDone)
  useKeepHold(useMyItem())

  const amDone = round.done.includes(myId)
  const isPlaying = (id: string) => round.players.some((player) => player.id === id)
  const active = (room?.players ?? []).filter((player) => player.isOnline && isPlaying(player.id))
  const doneCount = active.filter((player) => round.done.includes(player.id)).length

  return (
    <main className="flex h-dvh flex-col">
      <Flash kind="out" />
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3">
        <Timer endsAt={endsAt} />
        <div className="max-sm:order-last max-sm:w-full sm:short:flex-1">
          {room ? (
            <>
              <PlayersBar room={room} players={round.players} done={round.done} />
              <PrintLegend className="mt-1 short:sr-only" />
            </>
          ) : (
            solo
          )}
        </div>
        <div className="flex gap-2">
          <Button
            look={amDone ? 'plain' : 'main'}
            aria-pressed={amDone}
            onClick={() => setDone(!amDone)}
            className="max-sm:px-3! max-sm:text-base"
          >
            {room ? texts.rebuild.done(doneCount, active.length) : texts.solo.done}
          </Button>
          <MenuGap />
        </div>
      </header>
      <div className="relative min-h-0 flex-1">
        <RoomCanvas placeId={round.placeId} side={round.side}>
          <BuildScene />
        </RoomCanvas>
        {/* Рукописна примітка на дошці: відновлюють кімнату до темряви, а не після. */}
        <p aria-hidden="true" data-light-note className="pointer-events-none absolute top-1 left-3 -rotate-3 font-hand text-2xl text-paper drop-shadow-[0_1px_1px_rgb(43_33_24/0.6)] short:text-xl">
          {texts.rebuild.handNote}
        </p>
      </div>
      {round.desk ? (
        <section aria-label={texts.detective.cardsTitle} className="drawer max-h-[50%] overflow-y-auto px-3 pt-3 pb-[env(safe-area-inset-bottom)] short:max-h-[55%] short:p-2">
          <p className="mb-1 font-bold">{texts.detective.rebuildNote}</p>
          <CheckPanel desk={round.desk} items={round.items} />
        </section>
      ) : (
        <ItemTray place={PLACES[round.placeId]} items={round.items} />
      )}
    </main>
  )
}
