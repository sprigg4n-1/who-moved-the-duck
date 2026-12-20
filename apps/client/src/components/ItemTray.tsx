import { isFull, type ItemId, MAX_PLACED, type Place } from '@duck/shared'
import { texts } from '../i18n'
import { getItemIcons } from '../items/icons'
import { useNotes } from '../stores/notes'
import { useHeldBy, useMyItem, usePlaced, usePlayerColors, useRound } from '../stores/round'

export function ItemTray({ place, items }: { place: Place; items: ItemId[] }) {
  const placed = usePlaced()
  const heldBy = useHeldBy()
  const myItem = useMyItem()
  const colors = usePlayerColors()
  const notes = useNotes((state) => state.notes)
  const hold = useRound((state) => state.hold)
  const remove = useRound((state) => state.remove)
  const wasChanged = useRound(({ round }) => round?.phase === 'rebuild' && round.wasChanged)

  const icons = getItemIcons()
  const full = isFull(placed)
  const canRemove = myItem !== null && placed[myItem] !== undefined

  let hint = wasChanged ? texts.tray.pickItemAfterDark : texts.tray.pickItem
  if (canRemove) hint = texts.tray.moveOrRemove
  else if (myItem) hint = place.cabinet.hasDoors ? texts.tray.pickCell : texts.tray.pickOpenCell
  else if (full) hint = texts.tray.full

  return (
    <section aria-label={texts.tray.label} className="drawer pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-12 items-center gap-3 px-3 short:h-10">
        <p aria-live="polite" className="font-bold">
          {hint}
        </p>
        {canRemove && (
          <button
            type="button"
            onClick={remove}
            className="h-10 short:h-8 cursor-pointer rounded-lg bg-ink px-3 font-bold text-paper"
          >
            {texts.tray.remove}
          </button>
        )}
        <p className="ml-auto whitespace-nowrap tabular-nums">
          {texts.tray.placed(Object.keys(placed).length, MAX_PLACED)}
        </p>
      </div>
      <ul className="flex gap-1.5 overflow-x-auto px-3 pt-1.5 pb-3 short:pb-2">
        {items.map((id) => {
          const isPlaced = placed[id] !== undefined
          const isMine = myItem === id
          const holder = heldBy[id]
          const isTaken = holder !== undefined && !isMine
          return (
            <li key={id} className="min-w-22 flex-1">
              <button
                type="button"
                aria-pressed={isMine}
                disabled={isTaken || (full && !isPlaced)}
                onClick={() => hold(isMine ? null : id)}
                style={{ borderColor: holder && colors[holder] }}
                className={`relative flex w-full cursor-pointer flex-col items-center rounded-xl border-3 border-ink/15 bg-white pb-1 transition-transform duration-150 disabled:cursor-default aria-pressed:-translate-y-1.5 aria-pressed:border-ink aria-pressed:bg-sticker aria-pressed:shadow-[0_4px_0_var(--color-ink)] ${isTaken ? '' : 'disabled:opacity-40'}`}
              >
                {notes.includes(id) && (
                  <span
                    role="img"
                    aria-label={texts.tray.noted}
                    className="absolute top-1 right-1 size-3.5 rounded-full border-2 border-ink bg-sticker"
                  />
                )}
                <img
                  src={icons[id]}
                  alt=""
                  draggable={false}
                  className={`size-16 short:size-10 ${isPlaced ? 'opacity-30' : ''}`}
                />
                {texts.items[id]}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
