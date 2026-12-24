import type { AvatarId } from '@duck/shared'
import { Photo, Portrait } from '../components/Photo'
import { RoomCanvas } from '../room/RoomCanvas'
import { SHOWCASE } from '../room/showcase'
import { StillScene } from '../room/StillScene'
import { useSettings } from '../stores/settings'

/** Де кнопка кожного фото, у відсотках дошки. Між ними натягнуто нитку. */
const SUSPECTS: { avatar: AvatarId; x: number; y: number }[] = [
  { avatar: 'bear', x: 10, y: 8 },
  { avatar: 'owl', x: 90, y: 14 },
  { avatar: 'cat', x: 88, y: 66 },
  { avatar: 'rabbit', x: 12, y: 62 },
]

const THREAD = [...SUSPECTS, SUSPECTS[0]].map(({ x, y }) => `${x},${y}`).join(' ')

/**
 * Та сама нитка, але провисла: між кнопками вона вигинається вниз,
 * а на бокових відрізках трохи випинається назовні.
 */
const SAGGING_THREAD = SUSPECTS.map((from, index) => {
  const to = SUSPECTS[(index + 1) % SUSPECTS.length]
  const midX = (from.x + to.x) / 2
  const midY = (from.y + to.y) / 2
  const isSide = Math.abs(to.y - from.y) > Math.abs(to.x - from.x)
  const bendX = isSide ? midX + Math.sign(midX - 50) * 7 : midX
  const bendY = isSide ? midY : midY + 9
  return `${index === 0 ? `M${from.x},${from.y} ` : ''}Q${bendX},${bendY} ${to.x},${to.y}`
}).join(' ')

/** Кімната, що повільно крутиться, а довкола фото підозрюваних. Лише прикраса. */
export function HomeBoard({ className = '' }: { className?: string }) {
  const look = useSettings((state) => state.look)
  const isCutout = look !== 'board'
  return (
    <div aria-hidden="true" className={`pointer-events-none relative ${className}`}>
      {/* У коміксі кімната в центрі променів, як головний кадр сторінки. */}
      {look === 'noir' && <div data-rays className="absolute -inset-8" />}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        {isCutout ? (
          <>
            {/* Нитка з темним контуром, як усе вирізане з паперу чи намальоване в коміксі. */}
            <path d={SAGGING_THREAD} fill="none" stroke="var(--color-ink)" strokeWidth="6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            <path d={SAGGING_THREAD} fill="none" stroke="var(--color-thread)" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </>
        ) : (
          <polyline points={THREAD} fill="none" stroke="var(--color-thread)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <div className="absolute inset-0">
        <RoomCanvas placeId="apartment" isSpinning>
          <StillScene placement={SHOWCASE.apartment} />
        </RoomCanvas>
      </div>
      {SUSPECTS.map(({ avatar, x, y }, index) => (
        <div
          key={avatar}
          className="absolute -translate-x-1/2"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <Photo index={index} isSwinging className="p-1 pb-2 sm:p-1.5 sm:pb-4">
            <Portrait avatar={avatar} size="size-10 sm:size-16" className="px-0.5" />
          </Photo>
        </div>
      ))}
    </div>
  )
}
