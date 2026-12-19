import { useEffect, useSyncExternalStore } from 'react'
import { Notice } from './components/Notice'
import { Reconnecting } from './components/Reconnecting'
import { getLanguage, subscribeLanguage } from './i18n'
import { HomeScreen } from './screens/HomeScreen'
import { RoomScreen } from './screens/RoomScreen'
import { useRoom } from './stores/room'
import { useRoute } from './stores/route'

export default function App() {
  const code = useRoute((state) => state.code)
  const open = useRoom((state) => state.open)
  const close = useRoom((state) => state.close)
  // Тексти лежать не в стані React, тож після зміни мови перемальовуємо все дерево.
  useSyncExternalStore(subscribeLanguage, getLanguage)

  useEffect(() => {
    if (code) void open(code)
    else close()
  }, [code, open, close])

  return (
    <>
      <Reconnecting />
      <Notice />
      {code ? <RoomScreen /> : <HomeScreen />}
    </>
  )
}
