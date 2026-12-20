import { type ReactNode, useEffect, useRef } from 'react'

const LOOK = { paper: 'tape relative max-w-sm bg-paper shadow-[0_10px_22px_rgb(43_33_24/0.35)] short:max-w-xl short:p-4', board: 'max-w-4xl border-4 border-paper cork short:py-2.5' }

type Props = {
  label: string
  /** paper - аркуш, board - широка коркова дошка. */
  look?: keyof typeof LOOK
  onCancel: () => void
  children: ReactNode
}

/** Вікно поверх екрана. Esc закриває його, а решта сторінки поки недоступна. */
export function Dialog({ label, look = 'paper', onCancel, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault()
        // Esc у вкладеному вікні закриває лише його.
        if (event.target === event.currentTarget) onCancel()
      }}
      className={`m-auto w-full rounded-2xl p-5 text-left text-ink backdrop:bg-ink/60 motion-safe:animate-appear ${LOOK[look]}`}
    >
      {children}
    </dialog>
  )
}
