import { useState } from 'react'
import { language, texts } from '../i18n'
import { SUPPORT, supportMethods } from '../support'
import { Button } from './Button'
import { buttonClass } from './buttonClass'
import { FeedbackLink } from './Feedback'
import { Dialog } from './Dialog'

/** Пара слів від автора й посилання на сервіси донатів. Гроші й картка - лише на їхньому сайті. */
function SupportDialog({ onClose }: { onClose: () => void }) {
  const t = texts.support
  const methods = supportMethods(language)
  return (
    <Dialog label={t.title} onCancel={onClose}>
      <div className="flex flex-col gap-3">
        <h2 tabIndex={-1} className="text-2xl font-bold outline-none">
          {t.title}
        </h2>
        {t.note.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
        <div className="mt-1 flex flex-col gap-3">
          {methods.map((method, index) => (
            <a
              key={method}
              href={SUPPORT[method] ?? undefined}
              target="_blank"
              rel="noopener noreferrer"
              data-button={index === 0 ? 'main' : 'plain'}
              className={`${buttonClass(index === 0 ? 'main' : 'plain')} flex items-center justify-center py-2 text-center leading-tight`}
            >
              {t.methods[method]}
            </a>
          ))}
        </div>
        <p className="text-sm opacity-75">{t.safe}</p>
        <Button look="plain" onClick={onClose}>
          {t.close}
        </Button>
      </div>
    </Dialog>
  )
}

type Props = {
  /** link - підкреслений текст, button - звичайна кнопка (у налаштуваннях). */
  look?: 'link' | 'button'
  className?: string
}

/** «☕ Підтримати гру» разом з вікном. Без жодного способу не показується. */
export function SupportButton({ look = 'link', className = '' }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  if (supportMethods(language).length === 0) return null
  return (
    <>
      {look === 'link' ? (
        <button type="button" onClick={() => setIsOpen(true)} className={`cursor-pointer underline ${className}`}>
          {texts.support.open}
        </button>
      ) : (
        <Button look="plain" onClick={() => setIsOpen(true)} className={className}>
          {texts.support.open}
        </Button>
      )}
      {isOpen && <SupportDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}

/** Під кнопками кінця гри: підтримати й написати про баг. Тихо, одним рядком. */
export function AfterGameLinks() {
  return (
    <div className="flex basis-full flex-wrap items-baseline justify-center gap-x-4 gap-y-1">
      <SupportButton className="text-sm font-bold" />
      <FeedbackLink />
    </div>
  )
}
