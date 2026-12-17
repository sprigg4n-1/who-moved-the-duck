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
      <button
        type="button"
        onPointerDown={open}
        onPointerUp={close}
        onPointerLeave={close}
        onPointerCancel={close}
        onKeyDown={(event) => isHoldKey(event) && open()}
        onKeyUp={close}
        onBlur={close}
        onContextMenu={(event) => event.preventDefault()}
        className="relative h-64 w-full max-w-sm cursor-pointer touch-none rounded-2xl rounded-tl-none bg-folder p-3 shadow-lg select-none"
      >
        <span className="absolute -top-6 left-0 h-6.5 w-32 rounded-t-xl bg-folder" />
        {isOpen ? (
          <span className="flex h-full flex-col items-center justify-center gap-3 rounded-lg bg-paper p-3 shadow-md">
            <strong className="text-3xl">{title}</strong>
            <span className="text-lg">{task}</span>
          </span>
        ) : (
          <span className="flex h-full flex-col items-center justify-center gap-3">
            <Stamp className="mb-2 -rotate-6 border-4 px-4 py-1 font-display text-2xl">
              {texts.role.stamp}
            </Stamp>
            <strong className="text-2xl">{texts.role.folder}</strong>
            <span className="text-lg">{texts.role.hold}</span>
          </span>
        )}
      </button>
    </main>
  )
}
