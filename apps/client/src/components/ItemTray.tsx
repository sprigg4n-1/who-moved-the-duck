import { texts } from '../i18n'
import { getItemIcons } from '../items/icons'
import { ITEM_IDS, MAX_PLACED } from '../items/items'
import { isFull, usePlacement } from '../stores/placement'

export function ItemTray() {
  const { placed, selected, select, remove } = usePlacement()
  const icons = getItemIcons()
  const full = isFull(placed)
  const canRemove = selected !== null && placed[selected] !== undefined

  let hint = texts.tray.pickItem
  if (canRemove) hint = texts.tray.moveOrRemove
  else if (selected) hint = texts.tray.pickCell
  else if (full) hint = texts.tray.full

  return (
    <section aria-label={texts.tray.label} className="bg-paper pb-[env(safe-area-inset-bottom)]">
      <div className="flex h-12 items-center gap-3 px-3">
        <p aria-live="polite" className="font-bold">
          {hint}
        </p>
        {canRemove && (
          <button
            type="button"
            onClick={remove}
            className="h-10 cursor-pointer rounded-lg bg-ink px-3 font-bold text-paper"
          >
            {texts.tray.remove}
          </button>
        )}
        <p className="ml-auto whitespace-nowrap tabular-nums">
          {texts.tray.placed(Object.keys(placed).length, MAX_PLACED)}
        </p>
      </div>
      <ul className="flex gap-1.5 overflow-x-auto px-3 pb-3">
        {ITEM_IDS.map((id) => {
          const isPlaced = placed[id] !== undefined
          return (
            <li key={id} className="min-w-20 flex-1">
              <button
                type="button"
                aria-pressed={selected === id}
                disabled={full && !isPlaced}
                onClick={() => select(id)}
                className="flex w-full cursor-pointer flex-col items-center rounded-lg border-2 border-ink/15 bg-white pb-1 disabled:cursor-default disabled:opacity-40 aria-pressed:border-ink aria-pressed:bg-sticker"
              >
                <img
                  src={icons[id]}
                  alt=""
                  draggable={false}
                  className={`size-16 ${isPlaced ? 'opacity-30' : ''}`}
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
