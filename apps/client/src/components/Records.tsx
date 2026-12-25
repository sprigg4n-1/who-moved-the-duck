import { type Leaderboard, type LeaderboardEntry, LEADERBOARD_PERIODS, type LeaderboardPeriod } from '@duck/shared'
import { useEffect, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { texts } from '../i18n'
import { type AccountProblem, useAccount } from '../stores/account'
import { Button } from './Button'
import { Choice } from './Choice'
import { Dialog } from './Dialog'

/** Перші три місця - кольорові кружечки, як медалі. */
const MEDAL = ['bg-sticker', 'bg-paper', 'bg-folder']

function Row({ entry }: { entry: LeaderboardEntry }) {
  const t = texts.records
  return (
    <li
      className={`flex items-center gap-2 border-b border-ink/15 px-1 py-1.5 last:border-b-0 ${entry.isMe ? 'bg-sticker font-extrabold' : ''}`}
    >
      <span
        className={`flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm tabular-nums ${entry.place <= MEDAL.length ? `border-2 border-ink ${MEDAL[entry.place - 1]}` : ''}`}
      >
        {entry.place}
      </span>
      {entry.avatar ? (
        <Avatar id={entry.avatar} className="size-8 shrink-0" />
      ) : (
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/15 font-bold">
          {entry.name.charAt(0)}
        </span>
      )}
      <span className="min-w-0 flex-1 truncate font-bold">
        {entry.name}
        {entry.isMe && <span className="ml-1 text-sm font-normal">({t.you})</span>}
      </span>
      <span className="shrink-0 font-display tabular-nums">{t.points(entry.score)}</span>
    </li>
  )
}

function Table({ board }: { board: Leaderboard }) {
  const t = texts.records
  if (board.top.length === 0) return <p className="py-6 text-center font-bold">{t.empty}</p>
  return (
    <>
      <ol>
        {board.top.map((entry) => (
          <Row key={entry.place} entry={entry} />
        ))}
      </ol>
      {board.me && (
        <ol aria-label={t.you} className="mt-1 border-t-2 border-dashed border-ink/40 pt-1">
          <Row entry={board.me} />
        </ol>
      )}
    </>
  )
}

function RecordsDialog({ onClose }: { onClose: () => void }) {
  const t = texts.records
  const loadLeaderboard = useAccount((state) => state.loadLeaderboard)
  const isGuest = useAccount((state) => state.account === null)
  const [period, setPeriod] = useState<LeaderboardPeriod>('week')
  const [boards, setBoards] = useState<Partial<Record<LeaderboardPeriod, Leaderboard>>>({})
  const [problems, setProblems] = useState<Partial<Record<LeaderboardPeriod, AccountProblem>>>({})
  const board = boards[period]
  const problem = problems[period]

  // Кожну вкладку питаємо в сервера раз за відкриття вікна.
  useEffect(() => {
    if (board) return
    let isCurrent = true
    void loadLeaderboard(period).then((result) => {
      if (!isCurrent) return
      if (result.ok) setBoards((known) => ({ ...known, [period]: result.value }))
      else setProblems((known) => ({ ...known, [period]: result.error }))
    })
    return () => {
      isCurrent = false
    }
  }, [board, period, loadLeaderboard])

  let content = <p className="py-6 text-center font-bold opacity-70">{t.loading}</p>
  if (problem) content = <p role="alert" className="py-6 text-center font-bold text-thread">{texts.account.problems[problem]}</p>
  else if (board) content = <Table board={board} />

  return (
    <Dialog label={t.title} onCancel={onClose}>
      <h2 tabIndex={-1} className="mb-3 font-display text-2xl font-extrabold outline-none">
        {t.title}
      </h2>
      <Choice label={t.period} options={LEADERBOARD_PERIODS} value={period} format={(option) => t.periods[option]} onChange={setPeriod} />
      <div aria-live="polite" className="mt-3 max-h-[50dvh] overflow-y-auto">
        {content}
      </div>
      {isGuest && <p className="mt-3 text-sm font-bold text-balance">{t.guest}</p>}
      <Button look="plain" onClick={onClose} className="mt-4 w-full">
        {t.close}
      </Button>
    </Dialog>
  )
}

/** Кнопка й вікно з найкращими результатами гри самому. */
export function RecordsButton({ className = '' }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <Button look="plain" onClick={() => setIsOpen(true)} className={className}>
        {texts.records.open}
      </Button>
      {isOpen && <RecordsDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}
