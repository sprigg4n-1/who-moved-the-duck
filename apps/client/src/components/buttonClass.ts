const LOOK = {
  main: 'bg-thread text-paper shadow-[0_5px_0_var(--color-thread-dark)] enabled:active:translate-y-[5px]',
  plain: 'border-3 border-ink bg-paper text-ink shadow-[0_4px_0_var(--color-ink)] enabled:active:translate-y-1',
}

export type ButtonLook = keyof typeof LOOK

/** Вигляд кнопки. Окремо - для посилань, що виглядають як кнопка. */
export const buttonClass = (look: ButtonLook) =>
  `min-h-12 cursor-pointer rounded-2xl px-6 text-lg font-extrabold transition-[translate,box-shadow] duration-100 enabled:active:shadow-none disabled:cursor-default disabled:opacity-50 ${LOOK[look]}`
