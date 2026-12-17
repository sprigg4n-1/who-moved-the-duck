import { CODE_LENGTH } from '@duck/shared'
import { type FormEvent, useState } from 'react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { LanguageButton } from '../components/LanguageButton'
import { ProfileForm } from '../components/ProfileForm'
import { RulesButton } from '../components/Rules'
import { texts } from '../i18n'
import { type RoomProblem, useRoom } from '../stores/room'
import { useRoute } from '../stores/route'

function CodeForm() {
  const checkCode = useRoom((state) => state.checkCode)
  const goToRoom = useRoute((state) => state.goToRoom)
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState<RoomProblem | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const found = await checkCode(code)
    if (found) setProblem(found)
    else goToRoom(code)
  }

  return (
    <form onSubmit={submit} className="flex flex-col items-center gap-2">
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(event) => {
            setCode(event.target.value.replace(/\s/g, '').toUpperCase())
            setProblem(null)
          }}
          maxLength={CODE_LENGTH}
          aria-label={texts.home.code}
          placeholder={texts.home.code}
          autoCapitalize="characters"
          autoComplete="off"
          autoFocus
          className="h-12 w-40 rounded-xl border-2 border-ink/20 bg-white px-3 text-center text-lg font-bold placeholder:font-normal"
        />
        <Button type="submit" look="plain" disabled={code.length !== CODE_LENGTH}>
          {texts.home.enter}
        </Button>
      </div>
      {problem && (
        <p role="alert" className="font-bold">
          {texts.problems[problem]}
        </p>
      )}
    </form>
  )
}

export function HomeScreen() {
  const createRoom = useRoom((state) => state.createRoom)
  const [isCreating, setIsCreating] = useState(false)
  const [isEnteringCode, setIsEnteringCode] = useState(false)

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <LanguageButton className="absolute top-4 right-4" />
      <h1 className="text-4xl font-bold text-balance">{texts.title}</h1>
      <p className="mb-2 max-w-sm text-lg">{texts.home.rules}</p>
      <Button onClick={() => setIsCreating(true)}>{texts.home.create}</Button>
      {isEnteringCode ? (
        <CodeForm />
      ) : (
        <Button look="plain" onClick={() => setIsEnteringCode(true)}>
          {texts.home.join}
        </Button>
      )}
      <RulesButton />
      {isCreating && (
        <Dialog label={texts.profile.title} onCancel={() => setIsCreating(false)}>
          <ProfileForm onSubmit={createRoom} onCancel={() => setIsCreating(false)} />
        </Dialog>
      )}
    </main>
  )
}
