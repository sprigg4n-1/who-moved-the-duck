import { CODE_LENGTH } from '@duck/shared'
import { type FormEvent, useState } from 'react'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { SettingsButton } from '../components/Settings'
import { ProfileForm } from '../components/ProfileForm'
import { RulesButton } from '../components/Rules'
import { texts } from '../i18n'
import { type RoomProblem, useRoom } from '../stores/room'
import { useRoute } from '../stores/route'
import { HomeBoard } from './HomeBoard'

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
          className="h-12 w-40 rounded-xl border-3 border-ink bg-white px-3 text-center text-lg font-bold placeholder:font-normal"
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
  const goSolo = useRoute((state) => state.goSolo)
  const [isCreating, setIsCreating] = useState(false)
  const [isEnteringCode, setIsEnteringCode] = useState(false)

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 overflow-x-clip px-4 pt-18 pb-6 text-center short:grid short:grid-cols-2 short:content-center short:gap-y-3 short:py-4">
      <SettingsButton className="absolute top-4 right-4" />
      {/* Назва - на аркуші, приклеєному скотчем до дошки. */}
      <div className="paper tape relative -rotate-1 px-5 py-4 short:col-start-2 short:mt-12 short:mr-12 short:px-4 short:py-2">
        <div className="flex items-center justify-center gap-3 sm:gap-4 short:gap-3">
          <img
            src="/logo.svg"
            alt=""
            draggable={false}
            className="size-16 -rotate-4 rounded-2xl shadow-[0_4px_8px_rgb(43_33_24/0.3)] sm:size-20 short:size-12"
          />
          <h1 className="font-display text-2xl font-extrabold text-balance sm:text-4xl short:text-xl">
            {texts.title}
          </h1>
        </div>
        <p className="mt-1 font-hand text-2xl leading-none text-stamp short:text-xl">{texts.home.tagline}</p>
        <p className="mx-auto mt-2 max-w-sm leading-snug text-balance short:hidden">{texts.home.rules}</p>
      </div>
      <HomeBoard className="min-h-32 w-full max-w-xl flex-1 sm:max-h-96 short:col-start-1 short:row-span-2 short:row-start-1 short:h-80" />
      <div className="flex flex-col items-center gap-3 short:col-start-2">
        <Button onClick={() => setIsCreating(true)} className="w-full max-w-72">
          {texts.home.create}
        </Button>
        <div className="flex flex-wrap items-start justify-center gap-3">
          {isEnteringCode ? (
            <CodeForm />
          ) : (
            <Button look="plain" onClick={() => setIsEnteringCode(true)} className="px-4!">
              {texts.home.join}
            </Button>
          )}
          <Button look="plain" onClick={goSolo} className="px-4!">
            {texts.home.solo}
          </Button>
          <RulesButton className="px-4!" />
        </div>
      </div>
      {isCreating && (
        <Dialog label={texts.profile.title} onCancel={() => setIsCreating(false)}>
          <ProfileForm onSubmit={createRoom} onCancel={() => setIsCreating(false)} />
        </Dialog>
      )}
    </main>
  )
}
