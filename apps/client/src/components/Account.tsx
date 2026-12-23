import { NAME_MAX, NAME_MIN, PASSWORD_MAX, PASSWORD_MIN } from '@duck/shared'
import { type FormEvent, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { texts } from '../i18n'
import { type AccountMode, type AccountProblem, useAccount } from '../stores/account'
import { Button } from './Button'
import { Dialog } from './Dialog'

const MODES: readonly AccountMode[] = ['login', 'register']

const FIELD = 'h-12 rounded-xl border-3 border-ink bg-white px-3 text-lg'

function Problem({ problem }: { problem: AccountProblem | null }) {
  if (!problem) return null
  return (
    <p role="alert" className="font-bold text-thread">
      {texts.account.problems[problem]}
    </p>
  )
}

/** Вхід або реєстрація: нікнейм і пароль. */
function EnterForm({ onClose }: { onClose: () => void }) {
  const t = texts.account
  const enter = useAccount((state) => state.enter)
  const [mode, setMode] = useState<AccountMode>('login')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<AccountProblem | null>(null)
  const [isSending, setIsSending] = useState(false)
  const isRegister = mode === 'register'

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setIsSending(true)
    const found = await enter(mode, { name: name.trim(), password })
    setIsSending(false)
    if (found) setProblem(found)
    else onClose()
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 tabIndex={-1} className="text-2xl font-bold outline-none">
        {t.title}
      </h2>
      <div role="group" aria-label={t.title} className="flex gap-2">
        {MODES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            onClick={() => {
              setMode(option)
              setProblem(null)
            }}
            className="min-h-11 flex-1 cursor-pointer rounded-lg border-2 border-ink/20 bg-white font-bold aria-pressed:border-ink aria-pressed:bg-sticker"
          >
            {t.modes[option]}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        {t.name}
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            setProblem(null)
          }}
          maxLength={NAME_MAX}
          autoComplete="username"
          autoCapitalize="off"
          spellCheck={false}
          className={FIELD}
        />
        {isRegister && <span className="text-sm opacity-75">{t.nameHint}</span>}
      </label>
      <label className="flex flex-col gap-1">
        {t.password}
        <input
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setProblem(null)
          }}
          maxLength={PASSWORD_MAX}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          className={FIELD}
        />
        {isRegister && <span className="text-sm opacity-75">{t.passwordHint}</span>}
      </label>
      <Problem problem={problem} />
      <div className="flex gap-2">
        <Button look="plain" onClick={onClose} className="flex-1">
          {t.cancel}
        </Button>
        <Button
          type="submit"
          disabled={name.trim().length < NAME_MIN || password.length < PASSWORD_MIN || isSending}
          className="flex-1 px-3!"
        >
          {t.submit[mode]}
        </Button>
      </div>
    </form>
  )
}

/** Видалення назавжди: лише з паролем. */
function RemoveForm({ onBack }: { onBack: () => void }) {
  const t = texts.account
  const remove = useAccount((state) => state.remove)
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState<AccountProblem | null>(null)
  const [isSending, setIsSending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setIsSending(true)
    setProblem(await remove(password))
    setIsSending(false)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{t.removeTitle}</h2>
      <p>{t.removeNote}</p>
      <label className="flex flex-col gap-1">
        {t.password}
        <input
          type="password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setProblem(null)
          }}
          maxLength={PASSWORD_MAX}
          autoComplete="current-password"
          autoFocus
          className={FIELD}
        />
      </label>
      <Problem problem={problem} />
      <div className="flex gap-2">
        <Button look="plain" onClick={onBack} className="flex-1">
          {t.cancel}
        </Button>
        <Button type="submit" disabled={!password || isSending} className="flex-1 px-3!">
          {t.removeConfirm}
        </Button>
      </div>
    </form>
  )
}

function AccountDialog({ onClose }: { onClose: () => void }) {
  const t = texts.account
  const account = useAccount((state) => state.account)
  const logout = useAccount((state) => state.logout)
  const [isRemoving, setIsRemoving] = useState(false)

  let content = <EnterForm onClose={onClose} />
  if (account && isRemoving) content = <RemoveForm onBack={() => setIsRemoving(false)} />
  else if (account) {
    content = (
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold">{t.title}</h2>
        <div className="flex items-center gap-3">
          {account.avatar && <Avatar id={account.avatar} className="size-14" />}
          <p className="font-bold">{t.signedIn(account.name)}</p>
        </div>
        <p className="text-sm opacity-75">{t.perks}</p>
        <div className="flex gap-2">
          <Button
            look="plain"
            onClick={() => {
              logout()
              onClose()
            }}
            className="flex-1"
          >
            {t.logout}
          </Button>
          <Button onClick={onClose} className="flex-1">
            {t.close}
          </Button>
        </div>
        <button type="button" onClick={() => setIsRemoving(true)} className="cursor-pointer self-center text-sm text-stamp underline">
          {t.remove}
        </button>
      </div>
    )
  }

  return (
    <Dialog label={t.title} onCancel={onClose}>
      {content}
    </Dialog>
  )
}

/** Кнопка в кутку головної: «Увійти» або аватар і нікнейм. */
export function AccountButton({ className = '' }: { className?: string }) {
  const account = useAccount((state) => state.account)
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <Button look="plain" onClick={() => setIsOpen(true)} className={`min-h-11! px-3! text-base! ${className}`}>
        {account ? (
          <span className="flex max-w-32 items-center gap-1.5">
            {account.avatar && <Avatar id={account.avatar} className="-my-1 size-8 shrink-0" />}
            <span className="truncate">{account.name}</span>
          </span>
        ) : (
          texts.account.signIn
        )}
      </Button>
      {isOpen && <AccountDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}
