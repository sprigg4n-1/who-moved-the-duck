import { type RoomState, type RoundState, ROUNDS } from '@duck/shared'
import { useState } from 'react'
import { Button } from '../components/Button'
import { CheckPanel } from '../components/Detective'
import { Dialog } from '../components/Dialog'
import { MenuGap } from '../components/GameMenu'
import { Magnifier } from '../components/Magnifier'
import { Photo, Portrait } from '../components/Photo'
import { Timer } from '../components/Timer'
import { PrintIcon } from '../footprints/PrintIcon'
import { PrintLegend } from '../footprints/PrintLegend'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene } from '../room/StillScene'
import { useRound } from '../stores/round'

/** Червона нитка, намотана довкола фото обраного підозрюваного. */
function ThreadLoop() {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute -inset-2 size-[calc(100%+1rem)] motion-safe:animate-stamp"
    >
      <path
        d="M50 2 C12 1 2 6 3 50 C4 95 10 98 50 97 C92 98 98 92 97 50 C98 6 90 3 50 2 C18 4 5 12 5 46 C2 90 16 99 54 99 C94 96 95 88 95 54 C96 12 88 5 50 2"
        fill="none"
        stroke="var(--color-thread)"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

type Props = {
  room: RoomState
  myId: string
  round: Extract<RoundState, { phase: 'vote' }>
  endsAt: number
}

/** Картки детектива під час голосування: у вікні, бо картки гравців займають усе місце. */
function DeskButton({ round }: { round: Props['round'] }) {
  const [isOpen, setIsOpen] = useState(false)
  if (!round.desk) return null
  const close = () => setIsOpen(false)
  return (
    <>
      <Button look="plain" onClick={() => setIsOpen(true)} className="mt-1 min-h-10! px-4! text-base!">
        <span className="flex items-center gap-2">
          <Magnifier isDecorative />
          {texts.detective.cardsTitle}
        </span>
      </Button>
      {isOpen && (
        <Dialog label={texts.detective.cardsTitle} onCancel={close}>
          <h2 tabIndex={-1} className="mb-2 text-2xl font-bold outline-none short:text-xl">
            {texts.detective.cardsTitle}
          </h2>
          <CheckPanel desk={round.desk} items={round.items} />
          <Button look="plain" onClick={close} className="mt-3 w-full">
            {texts.detective.close}
          </Button>
        </Dialog>
      )}
    </>
  )
}

export function VoteScreen({ room, myId, round, endsAt }: Props) {
  const vote = useRound((state) => state.vote)
  const isOnline = (id: string) => room.players.some((player) => player.id === id && player.isOnline)

  return (
    <main className="flex h-dvh flex-col">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-3 pt-3">
        <div className="flex flex-col items-start short:flex-row short:items-baseline short:gap-3">
          <h1 className="font-display text-lg font-extrabold sm:text-2xl short:text-xl">{texts.vote.title}</h1>
          <p className="tabular-nums">
            {texts.vote.voted(round.voted.length, round.players.filter((p) => !p.hasLeft).length)}
          </p>
        </div>
        <Timer endsAt={endsAt} look="board" />
        <span className="justify-self-end">
          <MenuGap />
        </span>
      </header>
      <div className="flex min-h-0 flex-1 landscape:flex-row portrait:flex-col">
        <div className="min-h-0 min-w-0 flex-1">
          <RoomCanvas placeId={round.placeId} side={round.side}>
            <StillScene startsOpen placement={round.placed} movedBy={round.movedBy} />
          </RoomCanvas>
        </div>
        <section className="flex flex-col gap-3 overflow-y-auto p-3 landscape:w-1/2 landscape:max-w-xl">
          <div className="mt-auto text-center">
            <p aria-live="polite" className="font-bold short:sr-only">
              {round.myVote ? texts.vote.canChange : texts.vote.pick}
            </p>
            <p className="text-sm">{texts.vote.needed(round.round, ROUNDS, round.votesNeeded)}</p>
            <PrintLegend className="mt-1" />
            <DeskButton round={round} />
          </div>
          <ul className="mb-auto grid grid-cols-3 gap-x-3 gap-y-4 pt-1 short:gap-y-3">
            {round.players
              .filter((player) => !player.hasLeft)
              .map((player, index) => {
                const isMe = player.id === myId
                const isPicked = round.myVote === player.id
                const hasVoted = round.voted.includes(player.id)
                return (
                  <li key={player.id}>
                    <Photo index={index} className={isOnline(player.id) ? '' : 'opacity-60'}>
                      <button
                        type="button"
                        disabled={isMe}
                        aria-pressed={isPicked}
                        onClick={() => vote(player.id)}
                        className="flex w-full cursor-pointer flex-col items-center rounded-md p-1.5 pb-1 disabled:cursor-default aria-pressed:bg-sticker short:pb-0"
                      >
                        <Portrait
                          avatar={player.avatar}
                          size="size-14 short:size-9"
                          hasFrame
                          className="w-full"
                        />
                        <strong className="max-w-full truncate">{player.name}</strong>
                        <span className="flex items-center gap-1.5 short:leading-tight">
                          {isMe && texts.lobby.you}
                          {!isMe && (player.isDetective ? texts.detective.badge : texts.rebuild.sides[player.side])}
                          {player.isDetective ? <Magnifier isDecorative={!isMe} /> : <PrintIcon print={player.print} />}
                          {/* На телефоні боком рядка «голос є» не вміщається: лише галочка. */}
                          {hasVoted && (
                            <span aria-hidden="true" className="hidden font-bold short:inline">
                              ✓
                            </span>
                          )}
                        </span>
                        <span className="min-h-5 text-sm short:sr-only">{hasVoted && texts.vote.hasVoted}</span>
                      </button>
                      {isPicked && <ThreadLoop />}
                    </Photo>
                  </li>
                )
              })}
          </ul>
        </section>
      </div>
    </main>
  )
}
