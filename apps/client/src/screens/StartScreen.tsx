import { Button } from '../components/Button'
import { texts } from '../i18n'
import { useRound } from '../stores/round'

export function StartScreen() {
  const startRound = useRound((state) => state.startRound)
  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-bold text-balance">{texts.title}</h1>
      <p className="max-w-sm text-lg">{texts.start.rules}</p>
      <Button onClick={startRound}>{texts.start.button}</Button>
    </main>
  )
}
