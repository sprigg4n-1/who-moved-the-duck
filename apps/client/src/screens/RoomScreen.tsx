import { Button } from '../components/Button'
import { ChatPanel, ChatToast } from '../components/Chat'
import { ProfileForm } from '../components/ProfileForm'
import { texts } from '../i18n'
import { useRoom } from '../stores/room'
import { useRoute } from '../stores/route'
import { GameScreen } from './GameScreen'
import { LobbyScreen } from './LobbyScreen'

/** Усе за адресою /r/КОД: вхід, лобі й гра. Що саме показати, вирішує сервер. */
export function RoomScreen() {
  const view = useRoom((state) => state.view)
  const joinRoom = useRoom((state) => state.joinRoom)
  const goHome = useRoute((state) => state.goHome)

  if (view.kind === 'inside') {
    return (
      <>
        {view.room.phase === 'playing' ? (
          <GameScreen room={view.room} myId={view.myId} />
        ) : (
          <LobbyScreen room={view.room} myId={view.myId} />
        )}
        <ChatToast />
        <ChatPanel />
      </>
    )
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      {view.kind === 'form' && (
        <div className="w-full max-w-sm rounded-2xl bg-paper p-5 text-left">
          <ProfileForm
            takenAvatars={view.takenAvatars}
            onSubmit={(profile) => joinRoom(view.code, profile)}
            onCancel={goHome}
          />
        </div>
      )}
      {view.kind === 'problem' && (
        <>
          <p role="alert" className="text-2xl font-bold text-balance">
            {texts.problems[view.problem]}
          </p>
          <Button onClick={goHome}>{texts.toHome}</Button>
        </>
      )}
    </main>
  )
}
