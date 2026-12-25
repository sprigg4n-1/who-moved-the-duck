import { useEffect, useEffectEvent, useState } from 'react'
import { texts } from '../i18n'
import { useRoute } from '../stores/route'
import { Button } from './Button'
import { ChatButton } from './Chat'
import { Dialog } from './Dialog'
import { RulesButton } from './Rules'
import { Timer } from './Timer'
import { SettingsButton } from './Settings'

/** Займає в шапці екрана місце під кнопки чату й меню, щоб вони нічого не накрили. */
export function MenuGap() {
  return <span className="h-12 w-26 shrink-0" />
}

type Props = {
  /** Коли закінчиться фаза. null - час зараз не йде. */
  endsAt: number | null
  /** Де стоять кнопки. */
  className?: string
  /** Розмір кожної кнопки. */
  size?: string
  /** У грі самому чату немає. */
  hasChat?: boolean
  /** Що втратить гравець, якщо вийде. */
  leaveWarning?: string
  /** Гра самому: поки меню відкрите, час стоїть, а кімнату не видно. */
  pause?: { onPause: () => void; onResume: () => void }
}

/** Меню під час гри, а поруч чат. З друзями гра не зупиняється, тому таймер видно і в меню. Самому - пауза. */
export function GameMenu({ endsAt, className = 'top-3 right-3', size = 'size-12', hasChat = true, leaveWarning, pause }: Props) {
  const goHome = useRoute((state) => state.goHome)
  const guardLeave = useRoute((state) => state.guardLeave)
  const [isOpen, setIsOpen] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  /** Питання про вихід з'явилося від «Назад»: «Лишитися» тоді одразу повертає в гру. */
  const [isFromBack, setIsFromBack] = useState(false)
  const t = texts.menu

  // Поки меню на екрані, «Назад» у браузері не виводить з гри, а питає.
  useEffect(guardLeave, [guardLeave])

  const open = () => {
    if (!isOpen) pause?.onPause()
    setIsOpen(true)
  }

  // «Назад» посеред гри: одразу питання «Вийти з гри?».
  const askLeave = useEffectEvent(() => {
    if (!isOpen) setIsFromBack(true)
    open()
    setIsLeaving(true)
  })
  useEffect(
    () =>
      useRoute.subscribe((state) => {
        if (!state.isLeaveAsked) return
        state.answerLeave()
        askLeave()
      }),
    [],
  )

  const close = () => {
    setIsOpen(false)
    setIsLeaving(false)
    setIsFromBack(false)
    pause?.onResume()
  }

  return (
    <>
      <div className={`fixed z-10 flex gap-2 ${className}`}>
      {hasChat && <ChatButton className={size} />}
      <button
        type="button"
        aria-label={t.title}
        title={t.title}
        onClick={open}
        className={`chunky flex cursor-pointer items-center justify-center rounded-xl ${size}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>
      </div>
      {isOpen && (
        <Dialog label={t.title} onCancel={close} hidesBehind={pause !== undefined}>
          <header className="mb-1 flex items-center justify-between gap-3">
            <h2 tabIndex={-1} className="text-2xl font-bold outline-none">
              {isLeaving ? t.leaveQuestion : t.title}
            </h2>
            {endsAt !== null && <Timer endsAt={endsAt} />}
          </header>
          {isLeaving ? (
            <>
              <p className="mb-4">{leaveWarning ?? t.leaveWarning}</p>
              <div className="flex gap-2">
                <Button look="plain" onClick={goHome} className="flex-1">
                  {texts.leave}
                </Button>
                <Button onClick={() => (isFromBack ? close() : setIsLeaving(false))} className="flex-1">
                  {t.stay}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-4">{pause ? t.paused : t.notPaused}</p>
              <div className="flex flex-col gap-2">
                <Button onClick={close}>{t.resume}</Button>
                <div className="flex gap-2">
                  <SettingsButton isFull className="flex-1" />
                  <RulesButton className="flex-1 px-3!" />
                </div>
                <Button look="plain" onClick={() => setIsLeaving(true)}>
                  {t.leave}
                </Button>
              </div>
            </>
          )}
        </Dialog>
      )}
    </>
  )
}
