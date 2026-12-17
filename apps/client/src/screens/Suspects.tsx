import type { RoundPlayer, Votes } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { Mask } from '../avatars/Mask'
import { texts } from '../i18n'

type Props = {
  players: RoundPlayer[]
  votes: Votes
  thiefId: string
  /** Злодій уже зняв маску. */
  isUnmasked: boolean
}

/** Картки підозрюваних у розв'язці: хто за кого голосував і хто насправді злодій. */
export function Suspects({ players, votes, thiefId, isUnmasked }: Props) {
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {players.map((player) => {
        const isThief = isUnmasked && player.id === thiefId
        const voters = players.filter((voter) => votes[voter.id] === player.id)
        return (
          <li
            key={player.id}
            className={`flex w-24 flex-col short:w-22 short:p-1 items-center rounded-xl p-1.5 text-ink transition-all duration-700 motion-reduce:transition-none ${isThief ? 'z-10 scale-110 bg-sticker' : 'bg-paper'} ${isUnmasked && !isThief ? 'opacity-60' : ''}`}
          >
            <span className="relative size-12 short:size-9">
              <Avatar id={player.avatar} className="size-full" />
              <Mask isOff={isThief} />
            </span>
            <span className="max-w-full truncate font-bold">{player.name}</span>
            <span className="flex h-6 items-center" aria-label={texts.reveal.votes(voters.length)}>
              {voters.map((voter) => (
                <Avatar key={voter.id} id={voter.avatar} className="-mx-0.5 size-5" />
              ))}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
