import { useId } from 'react'

type Props<T extends string | number> = {
  label: string
  options: readonly T[]
  value: T
  /** Напис на кнопці варіанта. */
  format: (option: T) => string
  onChange: (option: T) => void
}

/** Назва й кілька варіантів, з яких обрано один. */
export function Choice<T extends string | number>({ label, options, value, format, onChange }: Props<T>) {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="mb-1 font-bold short:mb-0.5">
        {label}
      </p>
      <div className="flex gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={value === option}
            onClick={() => onChange(option)}
            className="min-h-11 min-w-0 flex-1 cursor-pointer rounded-lg border-2 border-ink/20 bg-white px-1 leading-tight font-bold tabular-nums short:min-h-9 short:text-sm aria-pressed:border-ink aria-pressed:bg-sticker"
          >
            {format(option)}
          </button>
        ))}
      </div>
    </div>
  )
}
