import type { ComponentProps } from 'react'

const LOOK = {
  main: 'bg-thread text-paper shadow-[0_5px_0_var(--color-thread-dark)] enabled:active:translate-y-[5px]',
  plain: 'border-3 border-ink bg-paper text-ink shadow-[0_4px_0_var(--color-ink)] enabled:active:translate-y-1',
}

type Props = ComponentProps<'button'> & {
  /** main - головна дія екрана, plain - решта. */
  look?: keyof typeof LOOK
}

export function Button({ look = 'main', className = '', ...props }: Props) {
  return (
    <button
      type="button"
      data-button={look}
      className={`min-h-12 cursor-pointer rounded-2xl px-6 text-lg font-extrabold transition-[translate,box-shadow] duration-100 enabled:active:shadow-none disabled:cursor-default disabled:opacity-50 ${LOOK[look]} ${className}`}
      {...props}
    />
  )
}
