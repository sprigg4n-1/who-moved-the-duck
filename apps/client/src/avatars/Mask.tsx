/** Маска злодія поверх аватара. У розв'язці її знімає лише справжній злодій. */
export function Mask({ isOff }: { isOff: boolean }) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`absolute inset-0 transition-all duration-700 ease-in motion-reduce:transition-none ${isOff ? 'translate-y-10 rotate-45 opacity-0' : ''}`}
    >
      <path
        d="M8 27 Q32 19 56 27 Q57 42 43 42 Q36 42 32 36 Q28 42 21 42 Q7 42 8 27 Z"
        fill="#2b2118"
      />
      <circle cx="22" cy="33" r="4.5" fill="white" />
      <circle cx="42" cy="33" r="4.5" fill="white" />
      <circle cx="22" cy="33" r="2" fill="#2b2118" />
      <circle cx="42" cy="33" r="2" fill="#2b2118" />
    </svg>
  )
}
