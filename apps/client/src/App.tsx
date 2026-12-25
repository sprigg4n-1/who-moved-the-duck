import { useEffect, useSyncExternalStore } from 'react'
import { NewSticker } from './components/NewSticker'
import { Notice } from './components/Notice'
import { Reconnecting } from './components/Reconnecting'
import { getLanguage, subscribeLanguage } from './i18n'
import { HomeScreen } from './screens/HomeScreen'
import { PrivacyScreen } from './screens/PrivacyScreen'
import { RoomScreen } from './screens/RoomScreen'
import { SoloScreen } from './screens/SoloScreen'
import { useRoom } from './stores/room'
import { useRoute } from './stores/route'
import { useSolo } from './stores/solo'

export default function App() {
  const code = useRoute((state) => state.code)
  const open = useRoom((state) => state.open)
  const close = useRoom((state) => state.close)
  const isSolo = useRoute((state) => state.isSolo)
  const isPrivacy = useRoute((state) => state.isPrivacy)
  const startSolo = useSolo((state) => state.start)
  const leaveSolo = useSolo((state) => state.leave)
  // Тексти лежать не в стані React, тож після зміни мови перемальовуємо все дерево.
  useSyncExternalStore(subscribeLanguage, getLanguage)

  useEffect(() => {
    if (code) void open(code)
    else close()
  }, [code, open, close])

  // Гра самому живе, поки відкрита її адреса.
  useEffect(() => {
    if (!isSolo) return
    startSolo()
    return leaveSolo
  }, [isSolo, startSolo, leaveSolo])

  return (
    <>
      <Reconnecting />
      <Notice />
      <NewSticker />
      {code && <RoomScreen />}
      {!code && isSolo && <SoloScreen />}
      {!code && !isSolo && (isPrivacy ? <PrivacyScreen /> : <HomeScreen />)}
    </>
  )
}
