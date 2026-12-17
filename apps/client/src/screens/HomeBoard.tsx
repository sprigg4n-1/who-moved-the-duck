import type { AvatarId, Placement } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { Photo } from '../components/Photo'
import { RoomCanvas } from '../room/RoomCanvas'
import { StillScene } from '../room/StillScene'

/** Вигадана розстановка для краси. З раундами вона не пов'язана. */
const SHOWCASE: Placement = {
  duck: { col: 0, row: 1 },
  cake: { col: 3, row: 2 },
  cactus: { col: 5, row: 0 },
  guitar: { col: 1, row: 0 },
  snowman: { col: 1, row: 3 },
  ball: { col: 5, row: 3 },
}

/** Де кнопка кожного фото, у відсотках дошки. Між ними натягнуто нитку. */
const SUSPECTS: { avatar: AvatarId; x: number; y: number }[] = [
  { avatar: 'bear', x: 10, y: 8 },
  { avatar: 'owl', x: 90, y: 14 },
  { avatar: 'cat', x: 88, y: 66 },
  { avatar: 'rabbit', x: 12, y: 62 },
]

const THREAD = [...SUSPECTS, SUSPECTS[0]].map(({ x, y }) => `${x},${y}`).join(' ')

/** Кімната, що повільно крутиться, а довкола фото підозрюваних. Лише прикраса. */
export function HomeBoard({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none relative ${className}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <polyline
          points={THREAD}
          fill="none"
          stroke="var(--color-thread)"
          strokeWidth="2.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="absolute inset-0">
        <RoomCanvas isSpinning>
          <StillScene placement={SHOWCASE} />
        </RoomCanvas>
      </div>
      {SUSPECTS.map(({ avatar, x, y }, index) => (
        <div
          key={avatar}
          className="absolute -translate-x-1/2"
          style={{ left: `${x}%`, top: `${y}%` }}
        >
          <Photo index={index} isSwinging className="p-1 pb-2 sm:p-1.5 sm:pb-4">
            <span
              className="block rounded-sm px-0.5 pt-1"
              style={{ background: `color-mix(in srgb, ${AVATAR_COLOR[avatar]} 30%, white)` }}
            >
              <Avatar id={avatar} className="size-10 sm:size-16" />
            </span>
          </Photo>
        </div>
      ))}
    </div>
  )
}
