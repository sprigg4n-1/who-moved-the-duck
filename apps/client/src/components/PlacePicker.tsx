import { PLACE_IDS, type PlaceId } from '@duck/shared'
import { texts } from '../i18n'

type Props = {
  selected: PlaceId
  /** Якщо не передати, місце лише видно: обирає ведучий. */
  onSelect?: (placeId: PlaceId) => void
}

/** Де буде гра. */
export function PlacePicker({ selected, onSelect }: Props) {
  const t = texts.lobby
  if (!onSelect) {
    return (
      <p>
        {t.place}: <strong>{texts.places[selected]}</strong>
      </p>
    )
  }
  return (
    <div role="group" aria-label={t.place} className="flex flex-wrap items-center gap-2">
      <span>{t.place}:</span>
      {PLACE_IDS.map((id) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === selected}
          onClick={() => onSelect(id)}
          className="min-h-11 cursor-pointer rounded-lg border-2 border-ink/20 bg-paper px-4 font-bold text-ink aria-pressed:border-ink aria-pressed:bg-sticker"
        >
          {texts.places[id]}
        </button>
      ))}
    </div>
  )
}
