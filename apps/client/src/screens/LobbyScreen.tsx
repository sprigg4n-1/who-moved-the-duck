import {
  canStart,
  getMissingCount,
  getUnreadyPlayers,
  MAX_PLAYERS,
  type Player,
  type RoomState,
} from '@duck/shared'
import { Button } from '../components/Button'
import { ChatButton } from '../components/Chat'
import { CopyLink } from '../components/CopyLink'
import { Photo, Portrait } from '../components/Photo'
import { PlacePicker } from '../components/PlaceMap'
import { RulesButton } from '../components/Rules'
import { RulesPicker } from '../components/RulesPicker'
import { SettingsButton } from '../components/Settings'
import { Stamp } from '../components/Stamp'
import { texts } from '../i18n'
import { useRoom } from '../stores/room'
import { useRoute } from '../stores/route'

function getStatus(player: Player): string {
  const t = texts.lobby
  if (!player.isOnline) return t.offline
  return player.isReady ? t.ready : t.notReady
}

/** Чого бракує, щоб почати. */
function getHint(room: RoomState, amHost: boolean): string {
  const t = texts.lobby
  const missing = getMissingCount(room)
  if (missing > 0) return t.needPlayers(missing)
  const unready = getUnreadyPlayers(room)
  if (unready.length > 0) return t.waitingFor(unready.map((player) => player.name))
  return amHost ? t.everyoneReady : t.waitingForHost
}

type SeatProps = { index: number; player: Player; isHost: boolean; isMe: boolean; onKick?: () => void }

function PlayerCard({ index, player, isHost, isMe, onKick }: SeatProps) {
  const t = texts.lobby
  const notes = [isMe && t.you, isHost && t.host].filter(Boolean).join(', ')
  const isStamped = player.isReady && player.isOnline
  return (
    <li data-me={isMe || undefined}>
      <Photo
        index={index}
        className={`flex h-full flex-col items-center p-2 text-center ${player.isOnline ? '' : 'opacity-60'}`}
      >
        <Portrait avatar={player.avatar} size="size-16" className="w-full" />
        <p className="mt-1 font-hand text-2xl leading-none font-bold">{player.name}</p>
        <p className="min-h-5 text-sm">{notes}</p>
        <p className="mt-1.5 flex min-h-8 items-center justify-center">
          {isStamped ? (
            <Stamp className="-rotate-3 border-2 px-2">{getStatus(player)}</Stamp>
          ) : (
            getStatus(player)
          )}
        </p>
        {onKick && (
          <button
            type="button"
            aria-label={t.kick(player.name)}
            title={t.kick(player.name)}
            onClick={onKick}
            className="absolute top-0 right-0 size-10 cursor-pointer text-xl"
          >
            ×
          </button>
        )}
      </Photo>
    </li>
  )
}

export function LobbyScreen({ room, myId }: { room: RoomState; myId: string }) {
  const t = texts.lobby
  const { setReady, setPlace, setRules, kick, start } = useRoom()
  const goHome = useRoute((state) => state.goHome)
  const amHost = room.hostId === myId
  const amReady = room.players.some((player) => player.id === myId && player.isReady)
  const emptySeats = MAX_PLAYERS - room.players.length
  // Поки людей мало, найпомітніше - посилання. Потім - готовність і старт.
  const needsPeople = getMissingCount(room) > 0
  const isStartable = canStart(room)

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-5 px-4 pt-4">
      <header className="flex flex-wrap items-center gap-x-2 gap-y-3">
        {/* Код - на ярлику справи. */}
        <h1 className="paper tape relative -rotate-2 px-3 py-1 text-lg">
          {t.code}: <strong className="font-display text-2xl font-extrabold tracking-wider">{room.code}</strong>
        </h1>
        <div className="ml-auto flex gap-2 sm:order-last">
          <SettingsButton />
          <ChatButton className="size-12" />
        </div>
        <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
          <RulesButton className="px-3! whitespace-nowrap" />
          <CopyLink look={needsPeople ? 'main' : 'plain'} className="flex-1 px-3! whitespace-nowrap" />
        </div>
      </header>

      <div className="flex flex-wrap gap-x-6 gap-y-2">
        <PlacePicker selected={room.placeId} onSelect={amHost ? setPlace : undefined} />
        <RulesPicker rules={room.rules} onChange={amHost ? setRules : undefined} />
      </div>

      <ul className="grid grid-cols-2 gap-4 pt-2 sm:grid-cols-3">
        {room.players.map((player, index) => (
          <PlayerCard
            key={player.id}
            index={index}
            player={player}
            isHost={player.id === room.hostId}
            isMe={player.id === myId}
            onKick={amHost && player.id !== myId ? () => kick(player.id) : undefined}
          />
        ))}
        {Array.from({ length: emptySeats }, (_, index) => (
          <li
            key={index}
            data-seat
            className="flex min-h-36 items-center justify-center rounded-md border-2 border-dashed border-ink/40"
          >
            {t.emptySeat}
          </li>
        ))}
      </ul>

      {/* Кнопки видно завжди, навіть коли місця гравців не вміщаються на екран. */}
      <footer data-drawer className="sticky bottom-0 -mx-4 mt-auto flex flex-col gap-3 rounded-t-2xl bg-paper shadow-[0_-6px_18px_rgb(43_33_24/0.3)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] short:gap-1 short:pt-1">
        <p aria-live="polite" className="text-center text-lg font-bold">
          {getHint(room, amHost)}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button look="plain" onClick={goHome}>
            {texts.leave}
          </Button>
          <Button
            look={amReady || needsPeople ? 'plain' : 'main'}
            onClick={() => setReady(!amReady)}
            className="flex-1 whitespace-nowrap"
          >
            {amReady ? t.iAmNotReady : t.iAmReady}
          </Button>
          {amHost && (
            <Button
              look={isStartable ? 'main' : 'plain'}
              disabled={!isStartable}
              onClick={start}
              className="flex-1 whitespace-nowrap"
            >
              {t.start}
            </Button>
          )}
        </div>
      </footer>
    </main>
  )
}
