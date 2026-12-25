import { CODE_LENGTH } from '@duck/shared'
import { type FormEvent, type ReactNode, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { AccountButton } from '../components/Account'
import { Button } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { Magnifier } from '../components/Magnifier'
import { PaperDuck } from '../components/PaperDuck'
import { PrivacyLink } from '../components/PrivacyLink'
import { SupportButton } from '../components/Support'
import { Photo } from '../components/Photo'
import { SettingsButton } from '../components/Settings'
import { ProfileForm } from '../components/ProfileForm'
import { RecordsButton } from '../components/Records'
import { RulesButton } from '../components/Rules'
import { texts } from '../i18n'
import { type RoomProblem, useRoom } from '../stores/room'
import { useRoute } from '../stores/route'
import { useSettings } from '../stores/settings'
import { useSoloBest } from '../stores/solo'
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

/** Нахил кожної смужки з назвою: ніби наклеювали руками. */
const STRIP_TILTS = ['-rotate-3', 'rotate-2 ml-3', '-rotate-1 ml-1']

/** Назва в паперовій аплікації: слова на смужках паперу, поруч качка в масці. */
function PaperTitle({ isChoosing }: { isChoosing: boolean }) {
  const t = texts.home
  const words = texts.title.split(' ')
  return (
    <div className={`relative flex w-full max-w-md flex-col items-center short:col-start-2 short:mt-12 lg:col-start-1 lg:row-start-1 lg:self-end ${isChoosing ? 'short:hidden' : ''}`}>
      <div className="relative w-full">
        <PaperDuck className="absolute -top-5 right-0 w-32 rotate-6 sm:w-44 short:-top-2 short:w-24" />
        <h1 className="relative flex flex-col items-start gap-2 text-left font-display text-4xl leading-none font-black sm:text-5xl short:gap-1 short:text-2xl">
          {words.map((word, index) => (
            <span
              key={word}
              className={`border-3 border-ink px-3 pt-1 pb-2 shadow-[3px_3px_0_var(--color-ink)] ${index === 1 ? 'bg-sticker' : 'bg-paper'} ${STRIP_TILTS[index % STRIP_TILTS.length]}`}
            >
              {word}
            </span>
          ))}
        </h1>
      </div>
      <p className="mt-3 -rotate-2 font-hand text-3xl leading-none font-bold text-stamp short:mt-1 short:text-2xl">{t.tagline}</p>
      <p className={`mx-auto mt-2 max-w-sm leading-snug font-bold text-balance short:hidden ${isChoosing ? 'hidden' : ''}`}>
        {t.rules}
      </p>
    </div>
  )
}

/** Промені вибуху з коміксу: зірка з нерівними кінцями навколо качки. */
const BURST = Array.from({ length: 24 }, (_, index) => {
  const angle = (index / 24) * Math.PI * 2
  const radius = index % 2 ? 30 : index % 4 ? 46 : 50
  return `${(50 + Math.cos(angle) * radius).toFixed(1)},${(50 + Math.sin(angle) * radius).toFixed(1)}`
}).join(' ')

/** Назва як обкладинка коміксу: підпис у жовтій плашці, останнє слово величезне, качка на вибуху. */
function NoirTitle({ isChoosing }: { isChoosing: boolean }) {
  const t = texts.home
  const words = texts.title.split(' ')
  const last = words.pop()
  return (
    <div className={`relative flex w-full max-w-md flex-col items-start short:col-start-2 short:mt-12 lg:col-start-1 lg:row-start-1 lg:self-end ${isChoosing ? 'short:hidden' : ''}`}>
      <div className="pointer-events-none absolute top-2 right-2 w-28 sm:w-40 short:top-4 short:right-4 short:w-20">
        <svg viewBox="0 0 100 100" className="absolute inset-0 size-full scale-125 motion-safe:animate-swing">
          <polygon points={BURST} fill="var(--color-sticker)" stroke="var(--color-ink)" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
        <PaperDuck className="relative w-full -rotate-6 drop-shadow-[2px_3px_0_var(--color-ink)]!" />
      </div>
      <h1 className="relative flex flex-col items-start text-left font-display leading-none font-bold uppercase">
        <span className="-rotate-2 border-3 border-ink bg-sticker px-3 py-1 text-xl tracking-wide shadow-[2px_2px_0_var(--color-ink)] sm:text-2xl short:text-base">
          {words.join(' ')}
        </span>
        <span className="mt-2 text-7xl tracking-tight text-paper [paint-order:stroke] [-webkit-text-stroke:7px_var(--color-ink)] [text-shadow:3px_3px_0_var(--color-ink)] sm:text-8xl short:mt-1 short:text-5xl">
          {last}
        </span>
      </h1>
      {/* Репліка в бульбашці з хвостиком донизу ліворуч. */}
      <p className="relative mt-4 ml-6 rotate-1 border-3 border-ink bg-paper px-4 py-2 text-lg leading-tight font-extrabold uppercase shadow-[2px_2px_0_var(--color-ink)] short:mt-2 short:text-base">
        {t.tagline}
        <span aria-hidden="true" className="absolute -bottom-3.5 left-6 size-5 rotate-45 border-r-3 border-b-3 border-ink bg-paper" />
      </p>
      <p className={`mt-5 max-w-sm border-l-4 border-ink bg-paper/80 px-3 py-1 text-left leading-snug font-bold text-balance short:hidden ${isChoosing ? 'hidden' : ''}`}>
        {t.rules}
      </p>
    </div>
  )
}

type CardProps = { index: number; picture: ReactNode; title: string; note: string; children: ReactNode }

/** Режим гри на приколотому фото. */
function ModeCard({ index, picture, title, note, children }: CardProps) {
  return (
    <Photo index={index} className="flex w-40 flex-col items-center gap-0.5 p-2 pb-3 text-ink sm:w-52 short:w-38 short:pb-2">
      <span className="felt flex h-24 w-full items-center justify-center rounded-sm sm:h-32 short:h-16">{picture}</span>
      <span className="mt-1 font-hand text-3xl leading-none font-bold short:text-2xl">{title}</span>
      <span className="mb-2 text-sm opacity-75 short:mb-1">{note}</span>
      {children}
    </Photo>
  )
}

export function HomeScreen() {
  const createRoom = useRoom((state) => state.createRoom)
  const goSolo = useRoute((state) => state.goSolo)
  const best = useSoloBest()
  const look = useSettings((state) => state.look)
  const [isChoosing, setIsChoosing] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [isEnteringCode, setIsEnteringCode] = useState(false)
  const t = texts.home

  const back = () => {
    setIsChoosing(false)
    setIsEnteringCode(false)
  }

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-4 overflow-x-clip px-4 pt-18 pb-6 text-center short:grid short:grid-cols-2 short:content-center short:gap-y-3 short:py-4 lg:grid lg:grid-cols-[minmax(0,30rem)_minmax(0,40rem)] lg:content-center lg:justify-center lg:gap-x-12 lg:gap-y-8">
      <div className="absolute top-4 right-4 flex gap-2">
        <AccountButton />
        <SettingsButton />
      </div>
      {isChoosing && (
        <Button look="plain" onClick={back} className="absolute top-4 left-4 z-10 min-h-11! px-4! text-base!">
          ‹ {t.back}
        </Button>
      )}
      {/* Назва - на аркуші, приклеєному скотчем до дошки, на паперових смужках або обкладинкою коміксу. Під час вибору на низькому екрані її місце займають картки. */}
      {look === 'papercut' && <PaperTitle isChoosing={isChoosing} />}
      {look === 'noir' && <NoirTitle isChoosing={isChoosing} />}
      <div
        className={`paper tape relative -rotate-1 px-5 py-4 short:col-start-2 short:mt-12 short:mr-12 short:px-4 short:py-2 lg:col-start-1 lg:row-start-1 lg:self-end ${isChoosing ? 'short:hidden' : ''} ${look !== 'board' ? 'hidden' : ''}`}
      >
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
        <p className="mt-1 font-hand text-2xl leading-none text-stamp short:text-xl">{t.tagline}</p>
        <p className={`mx-auto mt-2 max-w-sm leading-snug text-balance short:hidden ${isChoosing ? 'hidden' : ''}`}>{t.rules}</p>
      </div>
      {/* На телефоні під час вибору картки стають на місце кімнати. */}
      <HomeBoard
        className={`min-h-32 w-full max-w-xl flex-1 sm:max-h-96 short:col-start-1 short:row-span-2 short:row-start-1 short:h-80 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:h-[32rem] lg:max-h-none lg:max-w-none ${isChoosing ? 'hidden short:block lg:block' : ''}`}
      />
      {isChoosing ? (
        <section aria-label={t.choose} className="flex flex-col items-center gap-4 short:col-start-2 short:row-span-2 short:row-start-1 short:gap-2 lg:col-start-1 lg:row-span-1 lg:row-start-2 lg:self-start">
          <h2 className="font-hand text-3xl leading-none font-bold short:text-2xl">{t.choose}</h2>
          <div className="flex items-start justify-center gap-3 sm:gap-5 short:gap-2">
            <ModeCard
              index={0}
              title={t.friends}
              note={t.friendsNote}
              picture={
                <span className="flex">
                  {(['bear', 'cat', 'rabbit'] as const).map((id) => (
                    <Avatar key={id} id={id} className="-mx-1.5 size-12 short:size-9" />
                  ))}
                </span>
              }
            >
              <Button onClick={() => setIsCreating(true)} className="w-full px-2! text-base! short:min-h-10!">
                {t.create}
              </Button>
            </ModeCard>
            <ModeCard
              index={1}
              title={t.solo}
              note={best > 0 ? t.soloBest(best) : t.soloNote}
              picture={
                <span className="flex items-end">
                  <Avatar id="owl" className="size-14 short:size-10" />
                  <Magnifier isDecorative className="-ml-2 size-8 text-paper short:size-6" />
                </span>
              }
            >
              <Button onClick={goSolo} className="w-full px-2! text-base! short:min-h-10!">
                {t.soloStart}
              </Button>
            </ModeCard>
          </div>
          <div className="flex flex-wrap items-start justify-center gap-3">
            {isEnteringCode ? (
              <CodeForm />
            ) : (
              <Button look="plain" onClick={() => setIsEnteringCode(true)} className="px-4! short:min-h-10!">
                {t.join}
              </Button>
            )}
            <RecordsButton className="px-4! short:min-h-10!" />
          </div>
        </section>
      ) : (
        <div className="flex w-full flex-col items-center gap-3 short:col-start-2 lg:col-start-1 lg:row-start-2 lg:self-start">
          <Button onClick={() => setIsChoosing(true)} className="min-h-16! w-full max-w-80 font-display text-2xl! tracking-wide short:min-h-14!">
            {t.play}
          </Button>
          <RulesButton className="px-4!" />
        </div>
      )}
      <footer className="absolute bottom-1.5 left-1/2 flex -translate-x-1/2 items-baseline gap-4 short:bottom-1 short:left-auto short:right-3 short:translate-x-0">
        <SupportButton className="text-sm font-bold whitespace-nowrap" />
        <PrivacyLink className="text-xs whitespace-nowrap opacity-70" />
      </footer>
      {isCreating && (
        <Dialog label={texts.profile.title} onCancel={() => setIsCreating(false)}>
          <ProfileForm onSubmit={createRoom} onCancel={() => setIsCreating(false)} />
        </Dialog>
      )}
    </main>
  )
}
