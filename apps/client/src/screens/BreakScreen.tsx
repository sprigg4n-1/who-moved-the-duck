import { type RoundState, ROUNDS } from '@duck/shared'
import { Stamp } from '../components/Stamp'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'

type Props = { round: Extract<RoundState, { phase: 'break' }>; endsAt: number }

/** Між раундами. Чи хтось був близько до правди, дізнаються лише в розв'язці. */
export function BreakScreen({ round, endsAt }: Props) {
  const t = texts.break
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-6 bg-night p-4 text-center text-paper short:gap-3">
      <Timer endsAt={endsAt} />
      <h1>
        <Stamp className="-rotate-3 border-4 bg-paper px-4 py-2 font-display text-2xl text-balance sm:text-3xl">
          {t.title}
        </Stamp>
      </h1>
      <p className="text-2xl font-bold">{t.round(round.nextRound, ROUNDS)}</p>
      <p className="max-w-md text-lg text-balance">{t.note}</p>
    </main>
  )
}
