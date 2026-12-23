/** Качка-злодій, вирізана з паперу: біла облямівка, темний контур і червона маска. Лише прикраса. */
export function PaperDuck({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={`drop-shadow-[5px_6px_0_var(--color-ink)] ${className}`}>
      <g stroke="var(--color-paper)" strokeWidth="14" strokeLinejoin="round" fill="var(--color-paper)">
        <ellipse cx="96" cy="140" rx="68" ry="44" />
        <circle cx="118" cy="72" r="44" />
        <path d="M150 78 L190 88 L150 100Z" />
        <path d="M30 126 L6 104 L40 112Z" />
      </g>
      <g stroke="var(--color-ink)" strokeWidth="3.5" strokeLinejoin="round">
        <ellipse cx="96" cy="140" rx="68" ry="44" fill="var(--color-sticker)" />
        <path d="M30 126 L6 104 L40 112Z" fill="var(--color-sticker)" />
        <path d="M62 132 C80 150 112 152 128 134" fill="none" />
        <circle cx="118" cy="72" r="44" fill="var(--color-sticker)" />
        <path d="M150 78 L190 88 L150 100Z" fill="#f28c28" />
        <path d="M74 62 Q118 44 162 62 L160 82 Q118 70 76 82Z" fill="var(--color-thread)" />
        <path d="M76 70 L52 58 M76 76 L50 80" fill="none" />
        <circle cx="104" cy="70" r="7" fill="var(--color-paper)" />
        <circle cx="138" cy="70" r="7" fill="var(--color-paper)" />
      </g>
      <circle cx="106" cy="71" r="3" fill="var(--color-ink)" />
      <circle cx="140" cy="71" r="3" fill="var(--color-ink)" />
    </svg>
  )
}
