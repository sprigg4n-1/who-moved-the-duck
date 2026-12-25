import {
  type CheckKind,
  type Desk,
  type ItemId,
  type RoundPlayer,
  SET_CHECK_SIZE,
} from '@duck/shared'
import { useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { AVATAR_COLOR } from '../avatars/colors'
import { texts } from '../i18n'
import { getItemIcons } from '../items/icons'
import { useAccessories } from '../stores/room'
import { useRound } from '../stores/round'
import { Button } from './Button'
import { describeCheck } from './describeCheck'
import { Magnifier } from './Magnifier'

const KINDS: CheckKind[] = ['item', 'set']

/** Хто з якого боку дивиться: детектив розпитуватиме саме їх. */
function Witnesses({ players }: { players: RoundPlayer[] }) {
  const t = texts.detective
  const accessoryOf = useAccessories()
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {players
        .filter((player) => !player.hasLeft)
        .map((player) => (
          <li
            key={player.id}
            style={{ borderColor: AVATAR_COLOR[player.avatar] }}
            className="flex items-center gap-1.5 rounded-full border-3 bg-paper pr-3 text-ink"
          >
            <Avatar id={player.avatar} accessory={accessoryOf(player.avatar)} className="size-9" />
            <span className="font-bold">{player.name}</span>
            {player.isDetective ? <Magnifier /> : <span>{t.side(player.side)}</span>}
          </li>
        ))}
    </ul>
  )
}

/** Замість кімнати під час погляду й темряви: детектив її не бачить. */
export function DeskBoard({ desk, note }: { desk: Desk; note: string }) {
  const t = texts.detective
  const left = KINDS.filter((kind) => !desk.checks.some((check) => check.kind === kind)).length
  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 overflow-y-auto px-4 py-2 short:gap-2">
      <Magnifier isDecorative className="size-14 text-sticker short:size-10" />
      <p className="max-w-md text-lg text-balance short:text-base">{note}</p>
      <Witnesses players={desk.players} />
      <p className="text-sm opacity-80">{t.cardsLeft(left)}</p>
    </div>
  )
}

type PickerProps = { kind: CheckKind; items: ItemId[]; onDone: () => void }

/** Вибір предметів для картки. Відкрити її можна лише один раз, тож спершу підтвердження. */
function Picker({ kind, items, onDone }: PickerProps) {
  const t = texts.detective
  const check = useRound((state) => state.check)
  const [picked, setPicked] = useState<ItemId[]>([])
  const icons = getItemIcons()
  const need = kind === 'set' ? SET_CHECK_SIZE : 1
  const toggle = (item: ItemId) => {
    if (picked.includes(item)) setPicked(picked.filter((one) => one !== item))
    else if (need === 1) setPicked([item])
    else if (picked.length < need) setPicked([...picked, item])
  }
  const open = () => {
    check(kind === 'item' ? { kind, item: picked[0] } : { kind, items: picked })
    onDone()
  }
  return (
    <div className="flex min-h-0 flex-col gap-2">
      <p className="font-bold">
        {t.pick(need)} {need > 1 && `(${picked.length}/${need})`}
      </p>
      <ul className="grid min-h-0 grid-cols-4 gap-1.5 overflow-y-auto sm:grid-cols-7">
        {items.map((id) => (
          <li key={id}>
            <button
              type="button"
              aria-pressed={picked.includes(id)}
              onClick={() => toggle(id)}
              className="flex w-full cursor-pointer flex-col items-center rounded-lg border-3 border-ink/10 bg-white pb-0.5 aria-pressed:border-thread aria-pressed:bg-sticker"
            >
              <img src={icons[id]} alt="" draggable={false} className="size-11 short:size-9" />
              <span className="max-w-full truncate text-xs">{texts.items[id]}</span>
            </button>
          </li>
        ))}
      </ul>
      {/* Кнопки липнуть донизу: на телефоні список предметів довший за панель. */}
      <div className="sticky bottom-0 flex gap-2 bg-paper py-1">
        <Button look="plain" onClick={onDone} className="min-h-10! flex-1 px-3! text-base!">
          {t.back}
        </Button>
        <Button disabled={picked.length !== need} onClick={open} className="min-h-10! flex-1 px-3! text-base!">
          {t.open}
        </Button>
      </div>
    </div>
  )
}

/** Дві картки детектива: що вже відкрито й що ще можна відкрити. */
export function CheckPanel({ desk, items }: { desk: Desk; items: ItemId[] }) {
  const t = texts.detective
  const [picking, setPicking] = useState<CheckKind | null>(null)
  if (picking) return <Picker kind={picking} items={items} onDone={() => setPicking(null)} />
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm">{t.onlyYou}</p>
      <ul className="grid gap-2 sm:grid-cols-2 short:grid-cols-2">
        {KINDS.map((kind) => {
          const used = desk.checks.find((check) => check.kind === kind)
          return (
            <li key={kind} className="flex flex-col gap-1 rounded-lg border-2 border-ink/15 bg-white p-2">
              <p className="font-bold">{t.cards[kind]}</p>
              {used ? (
                <>
                  {describeCheck(used).map((line) => (
                    <p key={line} className="leading-tight font-bold text-stamp">
                      {line}
                    </p>
                  ))}
                  <p className="text-xs opacity-70">{t.round(used.round)}</p>
                </>
              ) : (
                <>
                  <p className="text-sm leading-tight">{t.hints[kind]}</p>
                  <Button onClick={() => setPicking(kind)} className="mt-auto min-h-10! px-3! text-base!">
                    {t.choose}
                  </Button>
                </>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
