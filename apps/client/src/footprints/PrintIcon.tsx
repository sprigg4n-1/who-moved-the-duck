import type { Print } from '@duck/shared'
import { texts } from '../i18n'
import { PRINT_COLOR, PRINT_SHAPES } from './shapes'

/** Значок сліду. isDecorative - якщо поруч уже є назва. */
export function PrintIcon({
  print,
  isDecorative = false,
  className = 'size-5',
}: {
  print: Print
  isDecorative?: boolean
  className?: string
}) {
  const label = isDecorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': texts.prints.wouldLeave(texts.prints[print]) }
  return (
    <svg viewBox="-0.5 -0.5 1 1" className={`inline-block shrink-0 ${className}`} fill={PRINT_COLOR} {...label}>
      {!isDecorative && <title>{texts.prints.wouldLeave(texts.prints[print])}</title>}
      {PRINT_SHAPES[print].map(({ x, y, width, height, turn = 0 }) => (
        <ellipse
          key={`${x},${y}`}
          rx={width / 2}
          ry={height / 2}
          transform={`translate(${x} ${-y}) rotate(${-turn})`}
        />
      ))}
    </svg>
  )
}
