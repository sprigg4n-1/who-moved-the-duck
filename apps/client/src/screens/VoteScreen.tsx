import type { RoomState, RoundState } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { MenuGap } from '../components/GameMenu'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene } from '../room/StillScene'
import { useRound } from '../stores/round'

type Props = {
  room: RoomState
  myId: string
  round: Extract<RoundState, { phase: 'vote' }>
  endsAt: number
}

export function VoteScreen({ room, myId, round, endsAt }: Props) {
  const vote = useRound((state) => state.vote)
  const isOnline = (id: string) => room.players.some((player) => player.id === id && player.isOnline)

  return (
    <main className="flex h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 px-3 pt-3">
        <Timer endsAt={endsAt} />
        <div className="flex flex-col items-center short:flex-row short:items-baseline short:gap-4">
          <h1 className="text-2xl font-bold">{texts.vote.title}</h1>
          <p className="tabular-nums">
            {texts.vote.voted(round.voted.length, round.players.filter((p) => !p.hasLeft).length)}
          </p>
        </div>
        <MenuGap />
      </header>
      <div className="flex min-h-0 flex-1 landscape:flex-row portrait:flex-col">
        <div className="min-h-0 min-w-0 flex-1">
          <RoomCanvas side={round.side}>
            <StillScene placement={round.placed} movedBy={round.movedBy} />
          </RoomCanvas>
        </div>
        <section className="flex flex-col gap-3 overflow-y-auto p-3 landscape:w-1/2 landscape:max-w-xl">
          <p aria-live="polite" className="mt-auto text-center font-bold">
            {round.myVote ? texts.vote.canChange : texts.vote.pick}
          </p>
          <ul className="mb-auto grid grid-cols-3 gap-2">
            {round.players
              .filter((player) => !player.hasLeft)
              .map((player) => {
                const isMe = player.id === myId
                return (
                  <li key={player.id}>
                    <button
                      type="button"
                      disabled={isMe}
                      aria-pressed={round.myVote === player.id}
                      onClick={() => vote(player.id)}
                      style={{ borderColor: AVATAR_COLOR[player.avatar] }}
                      className={`flex w-full cursor-pointer flex-col items-center rounded-xl border-4 bg-paper p-2 disabled:cursor-default aria-pressed:bg-sticker aria-pressed:outline-4 aria-pressed:outline-ink ${isOnline(player.id) ? '' : 'opacity-60'}`}
                    >
                      <Avatar id={player.avatar} className="size-14 short:size-9" />
                      <strong className="max-w-full truncate">{player.name}</strong>
                      <span>{isMe ? texts.lobby.you : texts.rebuild.sides[player.side]}</span>
                      <span className="min-h-5 text-sm">
                        {round.voted.includes(player.id) && texts.vote.hasVoted}
                      </span>
                    </button>
                  </li>
                )
              })}
          </ul>
        </section>
      </div>
    </main>
  )
}
