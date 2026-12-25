import { type History, type HistoryGame, type HistorySolo, MAX_PLACED, type PlayerStats } from '@duck/shared'
import { type ReactNode, useEffect, useState } from 'react'
import { language, texts } from '../i18n'
import { type AccountProblem, useAccount } from '../stores/account'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { Stickers } from './Stickers'

const formatDate = (at: string) =>
  new Intl.DateTimeFormat(language === 'uk' ? 'uk-UA' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(at))

/** Нахил карток по черзі: так вони схожі на приколоті до дошки. */
const TILTS = ['-rotate-1', 'rotate-1', 'rotate-0', '-rotate-2', 'rotate-2', '-rotate-1']

function StatCard({ index, label, value, note }: { index: number; label: string; value: ReactNode; note: string }) {
  return (
    <li className={`flex flex-col rounded-sm bg-paper px-3 py-2 text-ink shadow-[0_4px_8px_rgb(43_33_24/0.3)] ${TILTS[index % TILTS.length]}`}>
      <span className="text-sm font-bold">{label}</span>
      <span className="font-display text-3xl leading-tight short:text-2xl">{value}</span>
      <span className="text-sm opacity-75">{note}</span>
    </li>
  )
}

function Stats({ stats }: { stats: PlayerStats }) {
  const t = texts.cases
  const possible = stats.rounds * MAX_PLACED
  const accuracy = possible > 0 ? `${Math.round((stats.correct / possible) * 100)}%` : '—'
  const cards = [
    { label: t.stats.games, value: stats.games, note: t.wins(stats.wins) },
    { label: t.stats.thief, value: stats.thiefWins, note: t.ofGames(stats.thiefGames) },
    { label: t.stats.team, value: stats.teamWins, note: t.ofGames(stats.teamGames) },
    { label: t.stats.caught, value: stats.caught, note: t.ofGames(stats.teamGames) },
    { label: t.stats.accuracy, value: accuracy, note: t.accuracyNote },
    { label: t.stats.soloBest, value: stats.soloBest, note: t.ofGames(stats.soloGames) },
  ]
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {cards.map((card, index) => (
        <StatCard key={card.label} index={index} {...card} />
      ))}
    </ul>
  )
}

const OUTCOME_COLOR = { win: 'border-felt text-felt', loss: 'border-stamp text-stamp', none: 'border-ink/50 text-ink/60' }

function GameItem({ game }: { game: HistoryGame }) {
  const t = texts.cases
  return (
    <li className="flex flex-col gap-0.5 border-b border-ink/15 py-2 last:border-b-0">
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold">
          {t.roles[game.role]} · {game.places.map((place) => texts.places[place]).join(', ')}
        </span>
        <span className={`shrink-0 -rotate-3 rounded-sm border-2 px-1.5 text-sm font-extrabold uppercase ${OUTCOME_COLOR[game.outcome]}`}>
          {t.outcomes[game.outcome]}
        </span>
      </div>
      <span className="text-sm opacity-75">
        {formatDate(game.at)} · {t.players(game.players)} · {t.correct(game.correct, game.correctToWin)} ·{' '}
        {game.caughtRound === null ? t.notCaught : t.caught(game.caughtRound)}
      </span>
    </li>
  )
}

function SoloItem({ solo }: { solo: HistorySolo }) {
  const t = texts.cases
  return (
    <li className="flex flex-col gap-0.5 border-b border-ink/15 py-2 last:border-b-0">
      <span className="font-bold">{t.score(solo.score)}</span>
      <span className="text-sm opacity-75">
        {formatDate(solo.at)} · {t.levels(solo.passed, solo.levels)}
      </span>
    </li>
  )
}

function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="tape relative rounded-sm bg-paper px-3 pt-3 pb-1 text-ink shadow-[0_6px_12px_rgb(43_33_24/0.3)]">
      <h3 className="font-hand text-2xl leading-none font-bold">{title}</h3>
      {children}
    </section>
  )
}

function Content({ history }: { history: History }) {
  const t = texts.cases
  const { stats, games, solos } = history
  if (games.length === 0 && solos.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <p className="rounded-sm bg-paper p-4 text-center text-ink">{t.empty}</p>
        <Stickers stats={stats} />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-5">
      <Stats stats={stats} />
      <Stickers stats={stats} />
      <div className="grid items-start gap-5 sm:grid-cols-2">
        {games.length > 0 && (
          <Sheet title={t.friends}>
            <ol>
              {games.map((game) => (
                <GameItem key={game.at} game={game} />
              ))}
            </ol>
          </Sheet>
        )}
        {solos.length > 0 && (
          <Sheet title={t.solo}>
            <ol>
              {solos.map((solo) => (
                <SoloItem key={solo.at} solo={solo} />
              ))}
            </ol>
          </Sheet>
        )}
      </div>
    </div>
  )
}

/** «Мої справи»: статистика й останні ігри на корковій дошці. */
export function CasesDialog({ onClose }: { onClose: () => void }) {
  const t = texts.cases
  const loadHistory = useAccount((state) => state.loadHistory)
  const [history, setHistory] = useState<History | null>(null)
  const [problem, setProblem] = useState<AccountProblem | null>(null)

  useEffect(() => {
    let isCurrent = true
    void loadHistory().then((result) => {
      if (!isCurrent) return
      if (result.ok) setHistory(result.value)
      else setProblem(result.error)
    })
    return () => {
      isCurrent = false
    }
  }, [loadHistory])

  let content = <p data-light-note className="text-center font-hand text-2xl text-paper">{t.loading}</p>
  if (problem) content = <p role="alert" className="rounded-sm bg-paper p-4 text-center font-bold text-thread">{texts.account.problems[problem]}</p>
  else if (history) content = <Content history={history} />

  return (
    <Dialog look="board" label={t.title} onCancel={onClose}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 tabIndex={-1} className="paper -rotate-1 px-4 py-1 font-display text-xl font-extrabold text-ink outline-none sm:text-2xl">
          {t.title}
        </h2>
        <Button look="plain" onClick={onClose} className="min-h-11! px-4! text-base!">
          {t.close}
        </Button>
      </div>
      <div aria-live="polite">{content}</div>
    </Dialog>
  )
}
