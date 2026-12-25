import type { AvatarId } from '@duck/shared'
import type { ReactNode } from 'react'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { useAccessories } from '../stores/room'

/** Фото висять трохи криво, але для того самого місця завжди однаково. */
const TILTS = [-2, 1.5, -1, 2, -1.5, 1]

export function Pin({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-pin
      className={`size-4 rounded-full bg-thread shadow-[inset_-2px_-2px_0_rgb(0_0_0/0.2),0_3px_3px_rgb(43_33_24/0.35)] ${className}`}
    />
  )
}

type PortraitProps = {
  avatar: AvatarId
  /** Розмір самого аватара. */
  size: string
  /** Рамка кольору гравця: за нею картку впізнають біля міток у кімнаті. */
  hasFrame?: boolean
  className?: string
  children?: ReactNode
}

/** Знімок: аватар на світлому тлі свого кольору. */
export function Portrait({ avatar, size, hasFrame = false, className = '', children }: PortraitProps) {
  const color = AVATAR_COLOR[avatar]
  const accessoryOf = useAccessories()
  return (
    <span
      data-portrait
      className={`flex justify-center rounded-sm pt-1 ${hasFrame ? 'border-3' : ''} ${className}`}
      style={{ background: `color-mix(in srgb, ${color} 30%, white)`, borderColor: color }}
    >
      <span className={`relative ${size}`}>
        <Avatar id={avatar} accessory={accessoryOf(avatar)} className="size-full" />
        {children}
      </span>
    </span>
  )
}

type Props = {
  /** Яке це фото за рахунком: від цього залежить нахил. */
  index: number
  /** Гойдатися весь час, а не лише коли з'явилося. */
  isSwinging?: boolean
  className?: string
  children: ReactNode
}

/** Фото, приколоте до дошки кнопкою. */
export function Photo({ index, isSwinging = false, className = '', children }: Props) {
  const swing = isSwinging ? 'motion-safe:animate-swing' : 'motion-safe:animate-settle'
  return (
    <div
      data-photo
      style={{ rotate: `${TILTS[index % TILTS.length]}deg` }}
      className={`relative origin-top rounded-md bg-white shadow-[0_4px_8px_rgb(43_33_24/0.3)] ${swing} ${className}`}
    >
      <Pin className="absolute -top-2 left-1/2 z-10 -translate-x-1/2" />
      {children}
    </div>
  )
}
