import { NAME_MAX, NAME_MIN, PASSWORD_MAX, PASSWORD_MIN } from '@duck/shared'
import { type FormEvent, useId, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { texts } from '../i18n'
import { type AccountMode, type AccountProblem, useAccount } from '../stores/account'
import { Button } from './Button'
import { CasesDialog } from './Cases'
import { Dialog } from './Dialog'
import { PrivacyLink } from './PrivacyLink'

const MODES: readonly AccountMode[] = ['login', 'register']

const FIELD = 'h-12 rounded-xl border-3 border-ink bg-white px-3 text-lg'

type PasswordProps = {
  value: string
  onChange: (value: string) => void
  autoComplete: 'new-password' | 'current-password'
  hint?: string
  autoFocus?: boolean
}

/** Поле пароля з «оком»: натиск показує написане, ще один - ховає. */
function PasswordField({ value, onChange, autoComplete, hint, autoFocus = false }: PasswordProps) {
  const t = texts.account
  const id = useId()
  const [isShown, setIsShown] = useState(false)
  return (
    // Не <label> навколо: кнопка всередині нього спрацьовувала б від натиску на підпис.
    <div className="flex flex-col gap-1">
      <label htmlFor={id}>{t.password}</label>
      <div className="relative">
        <input
          id={id}
          type={isShown ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={PASSWORD_MAX}
          autoComplete={autoComplete}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={autoFocus}
          className={`${FIELD} w-full pr-13`}
        />
        <button
          type="button"
          aria-label={isShown ? t.hidePassword : t.showPassword}
          title={isShown ? t.hidePassword : t.showPassword}
          aria-pressed={isShown}
          onClick={() => setIsShown(!isShown)}
          className="absolute inset-y-0 right-0 flex w-12 cursor-pointer items-center justify-center rounded-r-xl text-ink/70 hover:text-ink"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {isShown && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>
      {hint && <span className="text-sm opacity-75">{hint}</span>}
    </div>
  )
}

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
      <PasswordField
        value={password}
        onChange={(value) => {
          setPassword(value)
          setProblem(null)
        }}
        autoComplete={isRegister ? 'new-password' : 'current-password'}
        hint={isRegister ? t.passwordHint : undefined}
      />
      <Problem problem={problem} />
      {isRegister && (
        <p className="text-sm">
          {t.privacyNote} <PrivacyLink className="font-bold" />
        </p>
      )}
      {/* Головна дія зверху на всю ширину: довгий напис не ламається в два рядки. */}
      <div className="flex flex-col gap-3">
        <Button type="submit" disabled={name.trim().length < NAME_MIN || password.length < PASSWORD_MIN || isSending}>
          {t.submit[mode]}
        </Button>
        <Button look="plain" onClick={onClose}>
          {t.cancel}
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
      <PasswordField
        value={password}
        onChange={(value) => {
          setPassword(value)
          setProblem(null)
        }}
        autoComplete="current-password"
        autoFocus
      />
      <Problem problem={problem} />
      <div className="flex flex-col gap-3">
        <Button type="submit" disabled={!password || isSending}>
          {t.removeConfirm}
        </Button>
        <Button look="plain" onClick={onBack}>
          {t.cancel}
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
  const [isShowingCases, setIsShowingCases] = useState(false)

  let content = <EnterForm onClose={onClose} />
  if (account && isRemoving) content = <RemoveForm onBack={() => setIsRemoving(false)} />
  else if (account) {
    content = (
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold">{t.title}</h2>
        <div className="flex items-center gap-3">
          {account.avatar && <Avatar id={account.avatar} accessory={account.accessory} className="size-14" />}
          <p className="font-bold">{t.signedIn(account.name)}</p>
        </div>
        {account.soloBest > 0 && <p className="font-hand text-2xl leading-none font-bold text-stamp">{t.soloBest(account.soloBest)}</p>}
        <p className="text-sm opacity-75">{t.perks}</p>
        <Button onClick={() => setIsShowingCases(true)}>{t.openCases}</Button>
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
          <Button look="plain" onClick={onClose} className="flex-1">
            {t.close}
          </Button>
        </div>
        <button type="button" onClick={() => setIsRemoving(true)} className="cursor-pointer self-center text-sm text-stamp underline">
          {t.remove}
        </button>
        {isShowingCases && <CasesDialog onClose={() => setIsShowingCases(false)} />}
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
            {account.avatar && <Avatar id={account.avatar} accessory={account.accessory} className="-my-1 size-8 shrink-0" />}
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
