const ANIMATION = {
  in: 'animate-flash-in',
  out: 'animate-flash-out',
  /** Не спалах, а світло, що вмикається. */
  light: 'animate-fade-from-night',
}

/** Спалах камери поверх екрана. Якщо система просить менше руху, замість нього м'яка поява. */
export function Flash({ kind }: { kind: keyof typeof ANIMATION }) {
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-10 ${ANIMATION[kind]} motion-reduce:animate-fade-from-night`}
    />
  )
}
