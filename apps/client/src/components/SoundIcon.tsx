export function SoundIcon({ isSilent }: { isSilent: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9.5V14.5H7.5L12 18.5V5.5L7.5 9.5Z" fill="currentColor" />
      <path
        d={isSilent ? 'M16 9.5L21 14.5M21 9.5L16 14.5' : 'M15.5 9Q17.5 12 15.5 15M18.5 6.5Q22 12 18.5 17.5'}
      />
    </svg>
  )
}
