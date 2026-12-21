import { DEFAULT_RULES, MAX_PLACED, ROUNDS } from '@duck/shared'
import { type ReactNode, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { Mask } from '../avatars/Mask'
import { texts } from '../i18n'
import { getItemIcons } from '../items/icons'
import { useRoom } from '../stores/room'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { Magnifier } from './Magnifier'

function Masked() {
  return (
    <span className="relative size-14">
      <Avatar id="cat" className="size-14" />
      <Mask isOff={false} />
    </span>
  )
}

/** Кімната згори: гравець бачить її лише зі свого боку. */
function OwnSide() {
  return (
    <>
      <svg viewBox="0 0 80 80" aria-hidden="true" className="absolute inset-0">
        <rect x="12" y="8" width="56" height="40" rx="3" fill="#73a5a0" />
        <path d="M40 66 L16 12 H64 Z" fill="#ffd166" opacity="0.85" />
        <rect x="30" y="13" width="20" height="9" rx="2" fill="#b5693a" />
        <circle cx="24" cy="36" r="5" fill="#e5383b" />
        <circle cx="52" cy="34" r="5" fill="#5b4bb0" />
      </svg>
      <Avatar id="bear" className="absolute bottom-0.5 size-8" />
    </>
  )
}

/** Качка на кольоровій мітці того, хто її переставив. */
function MarkedDuck() {
  return (
    <>
      <span
        className="absolute bottom-2 h-6 w-16 rounded-[50%]"
        style={{ background: AVATAR_COLOR.elephant }}
      />
      <img src={getItemIcons().duck} alt="" className="relative size-18" />
    </>
  )
}

function Suspects() {
  return (
    <>
      <Avatar id="bear" className="-mr-3 size-7 opacity-60" />
      <span className="relative z-10 rounded-lg border-2 border-thread bg-sticker p-0.5">
        <Avatar id="cat" className="size-10" />
      </span>
      <Avatar id="elephant" className="-ml-3 size-7 opacity-60" />
    </>
  )
}

/** Серця гри самому. */
function Hearts() {
  return (
    <span aria-hidden="true" className="text-2xl tracking-wider text-thread">
      ♥♥<span className="opacity-35">♥</span>
    </span>
  )
}

function Card({ isDark = false, picture, text }: { isDark?: boolean; picture: ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span
        className={`relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl ${isDark ? 'bg-night' : 'border-2 border-ink/15 bg-white'}`}
      >
        {picture}
      </span>
      <p>{text}</p>
    </li>
  )
}

/** Кнопка «Як грати» разом із вікном. У кімнаті числа в тексті - з її правил. */
export function RulesButton({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false)
  const rules = useRoom(({ view }) => (view.kind === 'inside' ? view.room.rules : DEFAULT_RULES))
  const close = () => setIsOpen(false)
  const { title, look, thief, rebuild, vote, detective, solo, close: closeLabel } = texts.rules

  return (
    <>
      <Button look="plain" onClick={() => setIsOpen(true)} className={className}>
        {title}
      </Button>
      {isOpen && (
        <Dialog label={title} onCancel={close} closesOutside>
          {/* Фокус на заголовку: інакше на низькому екрані вікно відкрилося б із кінця. */}
          <h2 tabIndex={-1} className="mb-4 text-2xl font-bold outline-none">
            {title}
          </h2>
          <ol className="flex flex-col gap-3">
            <Card picture={<OwnSide />} text={look(rules.lookSeconds)} />
            <Card isDark picture={<Masked />} text={thief} />
            <Card picture={<MarkedDuck />} text={rebuild} />
            <Card picture={<Suspects />} text={vote(rules.correctToWin, ROUNDS * MAX_PLACED)} />
            <Card picture={<Magnifier isDecorative className="size-12 text-ink" />} text={detective} />
            <Card picture={<Hearts />} text={solo} />
          </ol>
          <Button onClick={close} className="mt-5 w-full">
            {closeLabel}
          </Button>
        </Dialog>
      )}
    </>
  )
}
