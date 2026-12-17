import type { ReactNode } from 'react'

/** Відбиток печатки: червона рамка й великі літери. Розмір і нахил задає className. */
export function Stamp({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={`inline-block rounded-md border-stamp font-extrabold text-stamp uppercase motion-safe:animate-stamp ${className}`}
    >
      {children}
    </span>
  )
}
