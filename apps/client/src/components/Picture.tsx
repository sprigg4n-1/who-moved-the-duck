import type { ReactNode } from 'react'

type PictureProps = { label: string; isShown: boolean; captionClass?: string; children: ReactNode }

/** Кімната з підписом на розв'язці чи підсумку. */
export function Picture({ label, isShown, captionClass = '', children }: PictureProps) {
  return (
    <figure
      className={`flex min-h-0 min-w-0 flex-1 flex-col transition-opacity duration-700 ${isShown ? '' : 'opacity-0'}`}
    >
      <figcaption className={`pt-2 text-lg ${captionClass}`}>{label}</figcaption>
      <div className="min-h-0 flex-1">{children}</div>
    </figure>
  )
}
