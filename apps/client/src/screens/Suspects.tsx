import type { RoundPlayer, Votes } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { Mask } from '../avatars/Mask'
import { Portrait } from '../components/Photo'
import { Stamp } from '../components/Stamp'
import { texts } from '../i18n'
import { useAccessories } from '../stores/room'

type Props = {
  players: RoundPlayer[]
  votes: Votes
  thiefId: string
  /** Злодій уже зняв маску. */
  isUnmasked: boolean
}

/** Картки підозрюваних у розв'язці: хто за кого голосував і хто насправді злодій. */
export function Suspects({ players, votes, thiefId, isUnmasked }: Props) {
  const accessoryOf = useAccessories()
  return (
    <ul className="mt-3 flex flex-wrap justify-center gap-2 short:mt-3 short:gap-1.5">
      {players.map((player) => {
        const isThief = isUnmasked && player.id === thiefId
        const voters = players.filter((voter) => votes[voter.id] === player.id)
        return (
          <li
            key={player.id}
            className={`relative flex w-24 flex-col items-center rounded-md p-1.5 text-ink shadow-md short:w-22 short:p-1 transition-all duration-700 motion-reduce:transition-none ${isThief ? 'z-10 mx-2 scale-115 bg-sticker' : 'bg-white'} ${isUnmasked && !isThief ? 'scale-95 opacity-50' : ''}`}
          >
            <Portrait avatar={player.avatar} size="size-12 short:size-8" className="w-full">
              <Mask isOff={isThief} />
            </Portrait>
            {isThief && (
              <Stamp className="absolute -top-3 -rotate-6 border-2 bg-paper px-1.5 text-sm">
                {texts.reveal.thief}
              </Stamp>
            )}
            <span className="max-w-full truncate font-hand text-xl leading-tight font-bold short:text-lg short:leading-none">{player.name}</span>
            <span className="flex h-6 items-center short:h-5" aria-label={texts.reveal.votes(voters.length)}>
              {voters.map((voter) => (
                <Avatar key={voter.id} id={voter.avatar} accessory={accessoryOf(voter.avatar)} className="-mx-0.5 size-5" />
              ))}
            </span>
          </li>
        )
      })}
    </ul>
  )
}
