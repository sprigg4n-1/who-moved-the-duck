import type { RoomState, RoundPlayer } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { PrintIcon } from '../footprints/PrintIcon'
import { Magnifier } from './Magnifier'
import { texts } from '../i18n'
import { useAccessories } from '../stores/room'

type Props = { room: RoomState; players: RoundPlayer[]; done: string[] }

/** Хто з якого боку дивився і хто вже готовий. */
export function PlayersBar({ room, players, done }: Props) {
  const accessoryOf = useAccessories()
  const isOnline = (id: string) => room.players.some((player) => player.id === id && player.isOnline)
  return (
    <ul aria-label={texts.rebuild.players} className="flex flex-wrap justify-center gap-1.5">
      {players
        .filter((player) => !player.hasLeft)
        .map((player) => (
          <li
            key={player.id}
            style={{ borderColor: AVATAR_COLOR[player.avatar] }}
            className={`flex items-center gap-1 rounded-full border-3 bg-paper pr-2 shadow-[0_2px_0_rgb(43_33_24/0.3)] ${isOnline(player.id) ? '' : 'opacity-50'}`}
          >
            <Avatar id={player.avatar} accessory={accessoryOf(player.avatar)} className="size-8" />
            <span className="max-sm:sr-only short:sr-only">{player.name}</span>
            {player.isDetective ? (
              <Magnifier />
            ) : (
              <>
                <strong>{texts.rebuild.sides[player.side]}</strong>
                <PrintIcon print={player.print} />
              </>
            )}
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
