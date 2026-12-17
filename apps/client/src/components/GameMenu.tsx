import { useState } from 'react'
import { texts } from '../i18n'
import { useRoute } from '../stores/route'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { LanguageButton } from './LanguageButton'
import { RulesButton } from './Rules'
import { Timer } from './Timer'
import { VolumeSlider } from './VolumeSlider'

/** Займає в шапці екрана місце під кнопку меню, щоб вона нічого не накрила. */
export function MenuGap() {
  return <span className="size-12 shrink-0" />
}

type Props = {
  /** Коли закінчиться фаза. null - час зараз не йде. */
  endsAt: number | null
  /** Де стоїть кнопка. */
  className?: string
}

/** Меню під час гри. Гру воно не зупиняє, тому таймер видно і в ньому. */
export function GameMenu({ endsAt, className = 'top-3 right-3 size-12' }: Props) {
  const goHome = useRoute((state) => state.goHome)
  const [isOpen, setIsOpen] = useState(false)
  const [isLeaving, setIsLeaving] = useState(false)
  const t = texts.menu

  const close = () => {
    setIsOpen(false)
    setIsLeaving(false)
  }

  return (
    <>
      <button
        type="button"
        aria-label={t.title}
        title={t.title}
        onClick={() => setIsOpen(true)}
        className={`fixed z-10 flex cursor-pointer items-center justify-center rounded-xl border-2 border-ink/20 bg-paper text-ink ${className}`}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
          <path d="M4 7H20M4 12H20M4 17H20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </button>
      {isOpen && (
        <Dialog label={t.title} onCancel={close}>
          <header className="mb-1 flex items-center justify-between gap-3">
            <h2 tabIndex={-1} className="text-2xl font-bold outline-none">
              {isLeaving ? t.leaveQuestion : t.title}
            </h2>
            {endsAt !== null && <Timer endsAt={endsAt} />}
          </header>
          {isLeaving ? (
            <>
              <p className="mb-4">{t.leaveWarning}</p>
              <div className="flex gap-2">
                <Button look="plain" onClick={goHome} className="flex-1">
                  {texts.leave}
                </Button>
                <Button onClick={() => setIsLeaving(false)} className="flex-1">
                  {t.stay}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="mb-4">{t.notPaused}</p>
              <div className="flex flex-col gap-2">
                <Button onClick={close}>{t.resume}</Button>
                <VolumeSlider />
                <div className="flex gap-2">
                  <RulesButton className="flex-1 px-3!" />
                  <LanguageButton isFull className="flex-1" />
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
