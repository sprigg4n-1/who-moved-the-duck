import type { ComponentProps } from 'react'

const LOOK = {
  main: 'bg-thread text-white',
  plain: 'border-2 border-ink/20 bg-paper text-ink',
}

type Props = ComponentProps<'button'> & {
  /** main - головна дія екрана, plain - решта. */
  look?: keyof typeof LOOK
}

export function Button({ look = 'main', className = '', ...props }: Props) {
  return (
    <button
      type="button"
      className={`min-h-12 cursor-pointer rounded-xl px-6 text-lg font-bold shadow-[0_3px_0_rgb(43_33_24/0.3)] transition-[translate,box-shadow] duration-100 enabled:active:translate-y-[3px] enabled:active:shadow-none disabled:cursor-default disabled:opacity-50 ${LOOK[look]} ${className}`}
      {...props}
    />
  )
}
