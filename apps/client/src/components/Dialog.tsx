import { type MouseEvent, type PointerEvent, type ReactNode, useEffect, useRef } from 'react'

const LOOK = { paper: 'tape relative max-w-sm bg-paper shadow-[0_10px_22px_rgb(43_33_24/0.35)] short:max-w-xl short:p-4', board: 'max-w-4xl border-4 border-paper cork short:py-2.5' }

type Props = {
  label: string
  /** paper - аркуш, board - широка коркова дошка. */
  look?: keyof typeof LOOK
  onCancel: () => void
  /** Повністю закриває екран за вікном: на паузі кімнату не видно. */
  hidesBehind?: boolean
  children: ReactNode
}

/** Чи натиснуто саме на це вікно поза його рамкою, тобто на затемнення навколо. */
function isOutside(event: MouseEvent<HTMLDialogElement> | PointerEvent<HTMLDialogElement>): boolean {
  if (event.target !== event.currentTarget) return false
  const box = event.currentTarget.getBoundingClientRect()
  const { clientX: x, clientY: y } = event
  return x < box.left || x > box.right || y < box.top || y > box.bottom
}

/** Вікно поверх екрана. Esc або клік поза ним закриває його, а решта сторінки поки недоступна. */
export function Dialog({ label, look = 'paper', onCancel, hidesBehind = false, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  // Виділення тексту, яке закінчилося за рамкою, вікна не закриває.
  const isPressedOutside = useRef(false)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      data-hides-behind={hidesBehind || undefined}
      onCancel={(event) => {
        event.preventDefault()
        // Esc у вкладеному вікні закриває лише його.
        if (event.target === event.currentTarget) onCancel()
      }}
      onPointerDown={(event) => {
        isPressedOutside.current = isOutside(event)
      }}
      onClick={(event) => {
        if (isPressedOutside.current && isOutside(event)) onCancel()
        isPressedOutside.current = false
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-2xl p-5 text-left text-ink ${hidesBehind ? 'backdrop:bg-night' : 'backdrop:bg-ink/60'} motion-safe:animate-appear ${LOOK[look]}`}
    >
      {children}
    </dialog>
  )
}
