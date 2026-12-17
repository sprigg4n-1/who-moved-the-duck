import type { ComponentProps } from 'react'

/** Головна кнопка екрана. */
export function Button({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`min-h-12 cursor-pointer rounded-xl bg-thread px-6 text-lg font-bold text-white ${className}`}
      {...props}
    />
  )
}
