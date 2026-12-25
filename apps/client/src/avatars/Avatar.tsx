import type { AccessoryId, AvatarId } from '@duck/shared'
import type { ReactNode } from 'react'
import { Accessory } from './Accessory'
import { AVATAR_COLOR } from './colors'

const INK = '#2b2118'

/** Вуха й усе, що за головою. Саме вони роблять силует впізнаваним. */
const BEHIND: Record<AvatarId, ReactNode> = {
  bear: (
    <>
      <circle cx="15" cy="19" r="8" />
      <circle cx="49" cy="19" r="8" />
    </>
  ),
  cat: <path d="M11 32 L12 7 L30 20 Z M53 32 L52 7 L34 20 Z" />,
  elephant: (
    <>
      <ellipse cx="11" cy="33" rx="11" ry="15" />
      <ellipse cx="53" cy="33" rx="11" ry="15" />
    </>
  ),
  frog: (
    <>
      <circle cx="20" cy="18" r="10" />
      <circle cx="44" cy="18" r="10" />
    </>
  ),
  lion: <circle cx="32" cy="36" r="27" fill="#b5651d" />,
  mouse: (
    <>
      <circle cx="13" cy="17" r="12" />
      <circle cx="51" cy="17" r="12" />
    </>
  ),
  owl: <path d="M12 34 L10 9 L26 18 H38 L54 9 L52 34 Z" />,
  rabbit: (
    <>
      <ellipse cx="22" cy="14" rx="6.5" ry="14" />
      <ellipse cx="42" cy="14" rx="6.5" ry="14" />
    </>
  ),
}

const nose = <ellipse cx="32" cy="43" rx="4" ry="3" fill={INK} />

const FACE: Record<AvatarId, ReactNode> = {
  bear: (
    <>
      <ellipse cx="32" cy="45" rx="10" ry="8" fill="#f0d9bd" />
      {nose}
    </>
  ),
  cat: (
    <>
      {nose}
      <path d="M12 42 H22 M12 48 L22 46 M52 42 H42 M52 48 L42 46" stroke={INK} strokeWidth="1.5" />
    </>
  ),
  elephant: (
    <path
      d="M32 40 V52 Q32 58 38 57"
      fill="none"
      stroke="#3f79ad"
      strokeWidth="8"
      strokeLinecap="round"
    />
  ),
  frog: <path d="M20 46 Q32 56 44 46" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />,
  lion: nose,
  mouse: <circle cx="32" cy="45" r="4" fill="#f29ac0" />,
  owl: <path d="M27 39 H37 L32 49 Z" fill="#f59e42" />,
  rabbit: (
    <>
      <ellipse cx="32" cy="42" rx="3.5" ry="2.5" fill={INK} />
      <rect x="28" y="46" width="8" height="7" rx="1.5" fill="white" stroke={INK} />
    </>
  ),
}

type Props = {
  id: AvatarId
  /** Прикраса з наліпок, якщо гравець її надів. */
  accessory?: AccessoryId | null
  className?: string
}

export function Avatar({ id, accessory = null, className }: Props) {
  const eyeY = id === 'frog' ? 18 : 33
  const eyeShift = id === 'frog' ? 12 : 9
  return (
    <svg data-avatar viewBox="0 0 64 64" aria-hidden="true" overflow="visible" className={className} fill={AVATAR_COLOR[id]}>
      {BEHIND[id]}
      <ellipse cx="32" cy="38" rx="21" ry="20" />
      {FACE[id]}
      {[-eyeShift, eyeShift].map((shift) => (
        <g key={shift}>
          <circle cx={32 + shift} cy={eyeY} r="6.5" fill="white" />
          <circle cx={32 + shift * 0.9} cy={eyeY + 1} r="3.2" fill={INK} />
        </g>
      ))}
      {accessory && <Accessory id={accessory} eyeY={eyeY} eyeShift={eyeShift} isFrog={id === 'frog'} />}
    </svg>
  )
}
