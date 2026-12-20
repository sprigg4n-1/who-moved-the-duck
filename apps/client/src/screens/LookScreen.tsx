import { PLACES, type RoundState } from '@duck/shared'
import type { ReactNode } from 'react'
import { Flash } from '../components/Flash'
import { Timer } from '../components/Timer'
import { DeskBoard } from '../components/Detective'
import { FloorPrint } from '../footprints/FloorPrint'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene } from '../room/StillScene'
import { useRound } from '../stores/round'

type Props = {
  round: Extract<RoundState, { phase: 'look' }>
  endsAt: number
  /** Гра самому: кімнату видно з усіх боків, а замість боку - рівень і серця. */
  solo?: ReactNode
}

export function LookScreen({ round, endsAt, solo }: Props) {
  const { placeId, visible, side, isAgain, footprint, desk } = round
  const openWardrobe = useRound((state) => state.openWardrobe)
  return (
    <main className="flex h-dvh flex-col bg-night text-center text-paper">
      <Flash kind={isAgain ? 'light' : 'in'} />
      <header className="pt-4">
        <Timer endsAt={endsAt} />
      </header>
      {desk ? (
        <DeskBoard desk={desk} note={isAgain ? texts.detective.againNote : texts.detective.lookNote} />
      ) : (
        <div className="min-h-0 flex-1">
          <RoomCanvas placeId={placeId} side={side} onlyOwnSide={!solo} isFacingSide>
            <StillScene placement={visible} onWardrobeOpen={openWardrobe} />
            {footprint && <FloorPrint footprint={footprint} isNew />}
          </RoomCanvas>
        </div>
      )}
      <footer className="flex min-h-24 flex-col items-center justify-end gap-1 px-3 pb-4 short:min-h-0 short:pb-3">
        {footprint && (
          <p className="font-bold text-sticker">{texts.look.footprint(texts.prints[footprint.print])}</p>
        )}
        {isAgain && !desk && <p className="text-balance">{texts.look.changed}</p>}
        {!isAgain && !desk && (solo || side !== 'north') && PLACES[placeId].cabinet.hasDoors && <p>{texts.look.wardrobe}</p>}
        {solo ?? <p className="text-lg font-bold">{desk ? texts.detective.you : texts.look.side(side)}</p>}
      </footer>
    </main>
  )
}
