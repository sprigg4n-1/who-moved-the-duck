import type { AccessoryId } from '@duck/shared'

const INK = '#2b2118'

type Props = {
  id: AccessoryId
  /** Де очі: у жаби вони вгорі, над головою. */
  eyeY: number
  eyeShift: number
  /** Капелюхи в жаби вище, щоб не закрити очі. */
  isFrog: boolean
}

/** Прикраса з наліпок, намальована поверх аватара в тій самій сітці 64×64. */
export function Accessory({ id, eyeY, eyeShift, isFrog }: Props) {
  const hatShift = isFrog ? 'translate(0 -9)' : undefined
  switch (id) {
    case 'fedora':
      return (
        <g transform={hatShift}>
          <path d="M18 19 Q18 6 32 6 Q46 6 46 19 Z" fill="#5a4636" />
          <rect x="18" y="14" width="28" height="4" fill="#b8232a" />
          <ellipse cx="32" cy="19" rx="23" ry="4" fill="#4a382b" />
        </g>
      )
    case 'tophat':
      return (
        <g transform={hatShift}>
          <rect x="21" y="0" width="22" height="18" rx="2" fill="#1f1f1f" />
          <rect x="21" y="12" width="22" height="3.5" fill="#b8232a" />
          <ellipse cx="32" cy="18" rx="18" ry="3.5" fill="#111" />
        </g>
      )
    case 'crown':
      return (
        <g transform={hatShift}>
          <path d="M18 21 L19 6 L26 13 L32 3 L38 13 L45 6 L46 21 Z" fill="#ffc83d" stroke="#a87400" strokeWidth="1.2" />
          <circle cx="32" cy="15" r="2.4" fill="#e5383b" />
          <circle cx="23" cy="17" r="1.6" fill="#3f79ad" />
          <circle cx="41" cy="17" r="1.6" fill="#3f79ad" />
        </g>
      )
    case 'bowtie':
      return (
        <g>
          <path d="M32 57 L21 51 L21 63 Z M32 57 L43 51 L43 63 Z" fill="#e5383b" />
          <circle cx="32" cy="57" r="3" fill="#b8232a" />
        </g>
      )
    case 'scarf':
      return (
        <g>
          <path d="M13 50 Q32 61 51 50 L51 56 Q32 67 13 56 Z" fill="#2f8f5b" />
          <rect x="39" y="55" width="7" height="9" rx="1.5" fill="#26774b" transform="rotate(-12 42 59)" />
        </g>
      )
    case 'glasses':
      return (
        <g fill="rgb(255 255 255 / 0.2)" stroke={INK} strokeWidth="2.4">
          <circle cx={32 - eyeShift} cy={eyeY} r="8" />
          <circle cx={32 + eyeShift} cy={eyeY} r="8" />
          <path d={`M${32 - eyeShift + 8} ${eyeY} H${32 + eyeShift - 8}`} fill="none" />
        </g>
      )
    case 'monocle':
      return (
        <g>
          <path d={`M${32 + eyeShift + 6} ${eyeY + 6} Q${32 + eyeShift + 12} ${eyeY + 16} ${32 + eyeShift + 6} ${eyeY + 24}`} fill="none" stroke="#d4a017" strokeWidth="1.3" />
          <circle cx={32 + eyeShift} cy={eyeY} r="8.5" fill="rgb(255 255 255 / 0.25)" stroke="#d4a017" strokeWidth="2.6" />
        </g>
      )
    case 'eyepatch':
      return (
        <g>
          <path d={`M11 ${eyeY - 9} L53 ${eyeY - 4}`} stroke={INK} strokeWidth="2.4" />
          <ellipse cx={32 - eyeShift} cy={eyeY} rx="8" ry="7" fill={INK} />
        </g>
      )
  }
}
