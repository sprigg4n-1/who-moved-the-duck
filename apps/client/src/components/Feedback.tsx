import {
  FEEDBACK_CONTACT_MAX,
  FEEDBACK_KINDS,
  FEEDBACK_MAX,
  FEEDBACK_MIN,
  type FeedbackContext,
  type FeedbackError,
  type FeedbackKind,
} from '@duck/shared'
import { type FormEvent, useId, useState } from 'react'
import { language, texts } from '../i18n'
import { socket } from '../net/socket'
import { useRound } from '../stores/round'
import { useRoute } from '../stores/route'
import { useSettings } from '../stores/settings'
import { Button } from './Button'
import { Choice } from './Choice'
import { Dialog } from './Dialog'

const REPLY_TIMEOUT = 12_000
const FIELD = 'rounded-xl border-3 border-ink bg-white px-3 py-2 text-lg'

type Problem = FeedbackError | 'no-answer'

/** Де гравець зараз: лише назва екрана, без кодів кімнат. */
function readContext(): FeedbackContext {
  const { code, isSolo, isPrivacy } = useRoute.getState()
  const phase = useRound.getState().round?.phase
  const screen = code ? (phase ?? 'lobby') : isSolo ? `solo-${phase ?? 'start'}` : isPrivacy ? 'privacy' : 'home'
  return {
    screen,
    look: useSettings.getState().look,
    language,
    viewport: `${innerWidth}x${innerHeight}`,
  }
}

/** Форма відгуку. Після відправки показує подяку. */
export function FeedbackForm({ onClose }: { onClose: () => void }) {
  const t = texts.feedback
  const textId = useId()
  const contactId = useId()
  const [kind, setKind] = useState<FeedbackKind>('bug')
  const [text, setText] = useState('')
  const [contact, setContact] = useState('')
  const [problem, setProblem] = useState<Problem | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [isSent, setIsSent] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setIsSending(true)
    setProblem(null)
    try {
      const result = await socket
        .timeout(REPLY_TIMEOUT)
        .emitWithAck('feedback:send', { kind, text: text.trim(), contact: contact.trim(), context: readContext() })
      if (result.ok) setIsSent(true)
      else setProblem(result.error)
    } catch {
      setProblem('no-answer')
    }
    setIsSending(false)
  }

  if (isSent) {
    return (
      <div className="flex flex-col gap-4">
        <h2 tabIndex={-1} className="text-2xl font-bold outline-none">
          {t.thanks}
        </h2>
        <p>{t.thanksNote}</p>
        <Button onClick={onClose}>{t.close}</Button>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <h2 tabIndex={-1} className="text-2xl font-bold outline-none">
        {t.title}
      </h2>
      <Choice label={t.kind} options={FEEDBACK_KINDS} value={kind} format={(option) => t.kinds[option]} onChange={setKind} />
      <div className="flex flex-col gap-1">
        <label htmlFor={textId} className="font-bold">
          {t.text}
        </label>
        <textarea
          id={textId}
          value={text}
          onChange={(event) => setText(event.target.value)}
          maxLength={FEEDBACK_MAX}
          rows={5}
          placeholder={t.placeholder[kind]}
          className={`${FIELD} resize-none short:h-24`}
        />
        <span className="self-end text-sm tabular-nums opacity-60">
          {text.length}/{FEEDBACK_MAX}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={contactId} className="font-bold">
          {t.contact}
        </label>
        <input
          id={contactId}
          value={contact}
          onChange={(event) => setContact(event.target.value)}
          maxLength={FEEDBACK_CONTACT_MAX}
          autoComplete="email"
          autoCapitalize="off"
          spellCheck={false}
          className={`${FIELD} h-12`}
        />
        <span className="text-sm opacity-75">{t.contactHint}</span>
      </div>
      {problem && (
        <p role="alert" className="font-bold text-thread">
          {t.problems[problem]}
        </p>
      )}
      <div className="flex flex-col gap-3">
        <Button type="submit" disabled={text.trim().length < FEEDBACK_MIN || isSending}>
          {t.send}
        </Button>
        <Button look="plain" onClick={onClose}>
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}

/** Посилання «Знайшов баг? Напиши нам» разом з вікном форми. Під кнопками кінця гри. */
export function FeedbackLink({ className = '' }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)} className={`cursor-pointer text-sm underline ${className}`}>
        {texts.feedback.link}
      </button>
      {isOpen && (
        <Dialog label={texts.feedback.title} onCancel={() => setIsOpen(false)}>
          <FeedbackForm onClose={() => setIsOpen(false)} />
        </Dialog>
      )}
    </>
  )
}
