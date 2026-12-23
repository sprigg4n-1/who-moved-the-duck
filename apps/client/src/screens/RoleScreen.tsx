import type { Role } from '@duck/shared'
import { type KeyboardEvent, useState } from 'react'
import { Stamp } from '../components/Stamp'
import { Timer } from '../components/Timer'
import { texts } from '../i18n'

const isHoldKey = (event: KeyboardEvent) => event.key === ' ' || event.key === 'Enter'

/**
 * Роль видно, лише поки гравець утримує теку. Для свідка і злодія все однакове,
 * крім тексту: кольором чи розміром екран не має видати роль сусідові.
 */
export function RoleScreen({ role, endsAt }: { role: Role; endsAt: number }) {
  const [isOpen, setIsOpen] = useState(false)
  const open = () => setIsOpen(true)
  const close = () => setIsOpen(false)
  const { title, task } = texts.role[role]

  return (
    <main className="flex h-dvh flex-col items-center justify-center gap-6 p-4 text-center">
      <Timer endsAt={endsAt} />
      {/* Тека перевертається, поки її тримають: на звороті аркуш справи з роллю. */}
      <button
        type="button"
        aria-pressed={isOpen}
        onPointerDown={open}
        onPointerUp={close}
        onPointerLeave={close}
        onPointerCancel={close}
        onKeyDown={(event) => isHoldKey(event) && open()}
        onKeyUp={close}
        onBlur={close}
        onContextMenu={(event) => event.preventDefault()}
        className="relative mt-6 h-72 w-full max-w-sm cursor-pointer touch-none perspective-distant select-none"
      >
        <span
          className={`relative block size-full transform-3d motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out ${isOpen ? 'rotate-y-180' : ''}`}
        >
          <span
            data-folder
            aria-hidden={isOpen}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-2xl rounded-tl-none bg-folder p-3 shadow-lg backface-hidden"
          >
            <span data-folder-tab className="absolute -top-6 left-0 h-6.5 w-32 rounded-t-xl bg-folder" />
            <Stamp className="mb-2 -rotate-6 border-4 px-4 py-1 font-display text-2xl">{texts.role.stamp}</Stamp>
            <strong className="text-2xl">{texts.role.folder}</strong>
            <span className="text-lg">{texts.role.hold}</span>
          </span>
          <span
            data-sheet
            aria-hidden={!isOpen}
            className="paper absolute inset-0 flex rotate-y-180 flex-col rounded-lg p-4 text-left backface-hidden"
          >
            <span className="flex items-center justify-between gap-2 border-b-2 border-ink/25 pb-2 text-sm font-bold tracking-wide uppercase">
              {texts.role.folder}
              <span className="text-stamp">{texts.role.stamp}</span>
            </span>
            <span className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              {isOpen && (
                <Stamp className="-rotate-3 border-4 px-4 py-1 font-display text-3xl [animation-delay:250ms]">{title}</Stamp>
              )}
              <span className="text-lg leading-snug">{task}</span>
            </span>
          </span>
        </span>
      </button>
    </main>
  )
}
