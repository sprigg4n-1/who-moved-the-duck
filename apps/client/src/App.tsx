import { ItemTray } from './components/ItemTray'
import { Room } from './room/Room'

export default function App() {
  return (
    <main className="flex h-dvh flex-col">
      <div className="min-h-0 flex-1">
        <Room />
      </div>
      <ItemTray />
    </main>
  )
}
