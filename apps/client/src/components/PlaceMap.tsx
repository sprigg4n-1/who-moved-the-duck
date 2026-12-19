import { PLACE_CHOICES, type PlaceChoice } from '@duck/shared'
import { useState } from 'react'
import { texts } from '../i18n'
import { LOOKS } from '../room/looks'
import { RoomCanvas } from '../room/RoomCanvas'
import { SHOWCASE } from '../room/showcase'
import { StillScene } from '../room/StillScene'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { Photo } from './Photo'

/** Нитка між кнопками фото, у відсотках дошки: для двох рядів і для одного. */
const THREAD_IN_TWO_ROWS = '25,1 75,1 25,52 75,52'
const THREAD_IN_ONE_ROW = '12.5,2 37.5,12 62.5,2 87.5,12'

function Thread({ points, className }: { points: string; className: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full overflow-visible ${className}`}
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--color-thread)"
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

/** Знімок місця. Випадкове - темний, зі знаком питання. */
function Picture({ place }: { place: PlaceChoice }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none flex aspect-4/3 w-full items-center justify-center overflow-hidden rounded-sm bg-night"
      style={place === 'random' ? undefined : { background: LOOKS[place].walls[0] }}
    >
      {place === 'random' ? (
        <span className="font-display text-5xl font-extrabold text-sticker">?</span>
      ) : (
        <RoomCanvas placeId={place} side="south" isFacingSide isClose>
          <StillScene placement={SHOWCASE[place]} startsOpen />
        </RoomCanvas>
      )}
    </span>
  )
}

type Props = { selected: PlaceChoice; onSelect: (place: PlaceChoice) => void; onClose: () => void }

function MapDialog({ selected, onSelect, onClose }: Props) {
  const t = texts.map
  const [picked, setPicked] = useState(selected)
  const choose = () => {
    onSelect(picked)
    onClose()
  }

  return (
    <Dialog look="board" label={t.title} onCancel={onClose}>
      <h2 tabIndex={-1} className="mb-5 text-center text-2xl font-bold outline-none short:mb-3 short:text-xl">
        {t.title}
      </h2>
      <div className="relative">
        <Thread points={THREAD_IN_TWO_ROWS} className="sm:hidden short:hidden" />
        <Thread points={THREAD_IN_ONE_ROW} className="max-sm:hidden short:block" />
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:pb-6 short:grid-cols-4 short:pb-4">
          {PLACE_CHOICES.map((place, index) => (
            <li key={place} className="sm:even:translate-y-6 short:even:translate-y-4">
              <Photo index={index} className={place === picked ? 'ring-4 ring-sticker' : ''}>
                <button
                  type="button"
                  aria-pressed={place === picked}
                  onClick={() => setPicked(place)}
                  className="flex w-full cursor-pointer flex-col items-center rounded-md p-2 pb-1.5 aria-pressed:bg-sticker"
                >
                  <Picture place={place} />
                  <strong className="mt-1 text-lg leading-tight">{texts.places[place]}</strong>
                  <span className="text-sm">{t.levels[place]}</span>
                </button>
              </Photo>
            </li>
          ))}
        </ul>
      </div>
      <p
        aria-live="polite"
        className="mt-5 flex min-h-12 items-center justify-center text-center text-lg leading-tight font-bold text-balance short:mt-3 short:min-h-0"
      >
        {t.notes[picked]}
      </p>
      <div className="mt-3 flex justify-center gap-2">
        <Button look="plain" onClick={onClose} className="short:min-h-10!">
          {t.back}
        </Button>
        <Button onClick={choose} className="whitespace-nowrap short:min-h-10!">
          {t.choose}
        </Button>
      </div>
    </Dialog>
  )
}

type PickerProps = {
  selected: PlaceChoice
  /** Якщо не передати, місце лише видно: обирає ведучий. */
  onSelect?: (place: PlaceChoice) => void
}

/** Де буде гра, а для ведучого ще й кнопка, яка відкриває мапу. */
export function PlacePicker({ selected, onSelect }: PickerProps) {
  const t = texts.map
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="flex min-h-11 items-center gap-3 text-lg">
      <p>
        {texts.lobby.place}: <strong>{texts.places[selected]}</strong>
      </p>
      {onSelect && (
        <Button look="plain" onClick={() => setIsOpen(true)} className="min-h-11! px-4! text-base!">
          {t.change}
        </Button>
      )}
      {onSelect && isOpen && (
        <MapDialog selected={selected} onSelect={onSelect} onClose={() => setIsOpen(false)} />
      )}
    </div>
  )
}
