/** Спалах камери поверх екрана. Якщо система просить менше руху, замість нього м'яка поява. */
export function Flash({ kind }: { kind: 'in' | 'out' }) {
  const animation = kind === 'in' ? 'animate-flash-in' : 'animate-flash-out'
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-10 ${animation} motion-reduce:animate-fade-from-night`}
    />
  )
}
