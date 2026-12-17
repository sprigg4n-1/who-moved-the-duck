import { type ReactNode, useEffect, useRef } from 'react'

type Props = { label: string; onCancel: () => void; children: ReactNode }

/** Вікно поверх екрана. Esc закриває його, а решта сторінки поки недоступна. */
export function Dialog({ label, onCancel, children }: Props) {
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
      className="m-auto w-full max-w-sm rounded-2xl bg-paper p-5 text-left text-ink backdrop:bg-ink/60 motion-safe:animate-appear"
    >
      {children}
    </dialog>
  )
}
