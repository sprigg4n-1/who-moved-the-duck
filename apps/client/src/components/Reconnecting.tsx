import { texts } from '../i18n'
import { useRoom } from '../stores/room'

export function Reconnecting() {
  const isConnected = useRoom((state) => state.isConnected)
  if (isConnected) return null
  return (
    <p
      role="status"
      className="fixed inset-x-0 top-0 z-20 bg-sticker p-2 text-center font-bold text-ink"
    >
      {texts.reconnecting}
    </p>
  )
}
