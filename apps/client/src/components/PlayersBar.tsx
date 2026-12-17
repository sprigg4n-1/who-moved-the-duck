import type { RoomState, Side } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { texts } from '../i18n'

type Props = { room: RoomState; sides: Record<string, Side>; done: string[] }

/** Хто з якого боку дивився і хто вже готовий. */
export function PlayersBar({ room, sides, done }: Props) {
  return (
    <ul aria-label={texts.rebuild.players} className="flex flex-wrap justify-center gap-1.5">
      {room.players
        .filter((player) => sides[player.id])
        .map((player) => (
          <li
            key={player.id}
            style={{ borderColor: AVATAR_COLOR[player.avatar] }}
            className={`flex items-center gap-1 rounded-full border-3 bg-paper pr-2 ${player.isOnline ? '' : 'opacity-50'}`}
          >
            <Avatar id={player.avatar} className="size-8" />
            <span className="max-sm:sr-only">{player.name}</span>
            <strong>{texts.rebuild.sides[sides[player.id]]}</strong>
            {done.includes(player.id) && (
              <span role="img" aria-label={texts.rebuild.isDone}>
                ✓
              </span>
            )}
          </li>
        ))}
    </ul>
  )
}
