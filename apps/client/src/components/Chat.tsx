import { CHAT_MAX_LENGTH, type ChatMessage, isChatClosed } from '@duck/shared'
import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { texts } from '../i18n'
import { useChat } from '../stores/chat'
import { useRoom } from '../stores/room'
import { useRound } from '../stores/round'

function BubbleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
      <path
        d="M4 5.5h16v10H10l-4.5 3.5v-3.5H4z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Кнопка чату з лічильником нових повідомлень. */
export function ChatButton({ className = 'size-12' }: { className?: string }) {
  const unread = useChat((state) => state.unread)
  const open = useChat((state) => state.open)
  const t = texts.chat
  const label = unread > 0 ? `${t.title}. ${t.unread(unread)}` : t.title
  return (
    <button
      type="button"
      aria-label={label}
      title={t.title}
      onClick={open}
      className={`chunky relative flex shrink-0 cursor-pointer items-center justify-center rounded-xl ${className}`}
    >
      <BubbleIcon />
      {unread > 0 && (
        <span className="absolute -top-2 -right-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-stamp px-1 text-sm font-bold text-paper tabular-nums">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  )
}

/** Чуже повідомлення коротко з'являється згори, поки чат закритий. Натиск відкриває чат. */
export function ChatToast() {
  const latest = useChat((state) => state.latest)
  const isOpen = useChat((state) => state.isOpen)
  const open = useChat((state) => state.open)
  const shown = latest
  if (!shown || isOpen) return null
  return (
    <button
      type="button"
      onClick={open}
      className="fixed top-18 right-3 z-20 flex max-w-[min(20rem,calc(100vw-1.5rem))] cursor-pointer items-center gap-2 rounded-xl bg-paper py-1.5 pr-3 pl-1.5 text-left text-ink shadow-lg short:top-16"
    >
      <Avatar id={shown.avatar} accessory={shown.accessory} className="size-8 shrink-0" />
      <span className="min-w-0 truncate">
        <strong>{shown.name}:</strong> {shown.text}
      </span>
    </button>
  )
}

function Message({ message, isMine }: { message: ChatMessage; isMine: boolean }) {
  return (
    <li className={`flex items-end gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
      <Avatar id={message.avatar} accessory={message.accessory} className="size-8 shrink-0" />
      <p
        style={{ borderColor: AVATAR_COLOR[message.avatar] }}
        className="max-w-[80%] rounded-xl border-2 bg-white px-2.5 py-1 break-words"
      >
        {!isMine && <strong className="block text-sm">{message.name}</strong>}
        {message.text}
      </p>
    </li>
  )
}

/** Хто в кімнаті, і чиї повідомлення я не хочу бачити. */
function People({ myId }: { myId: string }) {
  const players = useRoom(({ view }) => (view.kind === 'inside' ? view.room.players : []))
  const muted = useChat((state) => state.muted)
  const toggleMute = useChat((state) => state.toggleMute)
  const t = texts.chat
  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <p className="mb-2 text-sm">{t.muteHint}</p>
      <ul className="flex flex-col gap-2">
        {players
          .filter((player) => player.id !== myId)
          .map((player) => {
            const isMuted = muted.includes(player.id)
            return (
              <li key={player.id} className="flex items-center gap-2">
                <Avatar id={player.avatar} accessory={player.accessory} className="size-9 shrink-0" />
                <span className={`flex-1 truncate font-bold ${isMuted ? 'line-through opacity-60' : ''}`}>
                  {player.name}
                </span>
                <button
                  type="button"
                  aria-pressed={isMuted}
                  onClick={() => toggleMute(player.id)}
                  className="min-h-10 cursor-pointer rounded-lg border-2 border-ink/20 bg-white px-3 font-bold aria-pressed:border-ink aria-pressed:bg-sticker"
                >
                  {isMuted ? t.show : t.hide}
                </button>
              </li>
            )
          })}
      </ul>
    </div>
  )
}

/**
 * Панель чату. Не модальна: кімнату видно й можна крутити. На телефоні - знизу
 * на пів екрана, на широкому й лежачому екрані - збоку.
 */
export function ChatPanel() {
  const isOpen = useChat((state) => state.isOpen)
  const close = useChat((state) => state.close)
  const messages = useChat((state) => state.messages)
  const muted = useChat((state) => state.muted)
  const send = useChat((state) => state.send)
  const nextAt = useChat((state) => state.nextAt)
  const myId = useRoom(({ view }) => (view.kind === 'inside' ? view.myId : ''))
  const isClosed = useRound((state) => isChatClosed(state.round?.phase ?? null))
  const [text, setText] = useState('')
  const [isPeople, setIsPeople] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const t = texts.chat

  const shown = messages.filter((message) => !muted.includes(message.playerId))

  // Нове повідомлення - прокрутити донизу.
  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: 'end' })
  }, [shown.length, isOpen, isPeople])

  // З мишею одразу можна писати. На телефоні клавіатура виринала б сама, тому там - ні.
  useEffect(() => {
    if (isOpen && matchMedia('(pointer: fine)').matches) input.current?.focus()
  }, [isOpen])

  if (!isOpen) return null

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const clean = text.trim()
    if (clean === '' || isClosed || Date.now() < nextAt) return
    send(clean)
    setText('')
  }

  return (
    <section
      aria-label={t.title}
      onKeyDown={(event) => event.key === 'Escape' && close()}
      className="fixed inset-x-0 bottom-0 z-30 flex h-[50dvh] flex-col rounded-t-2xl bg-paper text-left text-ink shadow-[0_-4px_20px_rgb(0_0_0/0.3)] sm:inset-x-auto sm:top-0 sm:right-0 sm:h-dvh sm:w-96 sm:rounded-none short:inset-x-auto short:top-0 short:right-0 short:h-dvh short:w-80 short:rounded-none"
    >
      <header className="flex items-center gap-2 border-b-2 border-ink/10 p-2 pl-3">
        <h2 className="flex-1 text-xl font-bold">{isPeople ? t.people : t.title}</h2>
        <button
          type="button"
          onClick={() => setIsPeople(!isPeople)}
          className="min-h-10 cursor-pointer rounded-lg px-2 font-bold underline"
        >
          {isPeople ? t.back : t.people}
        </button>
        <button
          type="button"
          aria-label={t.close}
          title={t.close}
          onClick={close}
          className="chunky flex size-10 cursor-pointer items-center justify-center rounded-lg"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
            <path d="M6 6L18 18M18 6L6 18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      {isPeople ? (
        <People myId={myId} />
      ) : (
        <>
          <ul ref={list} aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
            {shown.length === 0 && <li className="m-auto text-center opacity-70">{t.empty}</li>}
            {shown.map((message) => (
              <Message key={message.id} message={message} isMine={message.playerId === myId} />
            ))}
          </ul>
          {isClosed && <p className="border-t-2 border-ink/10 px-3 pt-2 text-sm font-bold">{t.closed}</p>}
          <form onSubmit={submit} className={`flex gap-2 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${isClosed ? '' : 'border-t-2 border-ink/10'}`}
          >
            <input
              ref={input}
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={CHAT_MAX_LENGTH}
              disabled={isClosed}
              placeholder={t.placeholder}
              aria-label={t.placeholder}
              enterKeyHint="send"
              className="min-h-11 min-w-0 flex-1 rounded-lg border-2 border-ink/20 bg-white px-3 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isClosed || text.trim() === ''}
              className="min-h-11 cursor-pointer rounded-lg bg-stamp px-4 font-bold text-paper disabled:cursor-default disabled:opacity-40"
            >
              {t.send}
            </button>
          </form>
        </>
      )}
    </section>
  )
}
