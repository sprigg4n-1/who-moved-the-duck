import { type PlayerStats, hasSticker, STICKERS } from '@duck/shared'
import { useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { texts } from '../i18n'
import { useAccount } from '../stores/account'

/** Наліпки трохи криво, як наклеєні від руки. */
const TILTS = ['-rotate-2', 'rotate-1', 'rotate-2', '-rotate-1']

/** Аркуш «Наліпки» в «Моїх справах»: отримані кольорові, решта сірі з умовою. Отриману прикрасу можна надіти. */
export function Stickers({ stats }: { stats: PlayerStats }) {
  const t = texts.stickers
  const account = useAccount((state) => state.account)
  const setAccessory = useAccount((state) => state.setAccessory)
  const [isSaving, setIsSaving] = useState(false)
  if (!account) return null
  const avatar = account.avatar ?? 'owl'

  const wear = async (accessory: (typeof STICKERS)[number]['accessory'] | null) => {
    setIsSaving(true)
    await setAccessory(accessory)
    setIsSaving(false)
  }

  return (
    <section className="tape relative rounded-sm bg-paper px-3 pt-3 pb-3 text-ink shadow-[0_6px_12px_rgb(43_33_24/0.3)]">
      <h3 className="mb-2 font-hand text-2xl leading-none font-bold">{t.title}</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STICKERS.map((sticker, index) => {
          const isEarned = hasSticker(stats, sticker)
          const isWorn = account.accessory === sticker.accessory
          const have = Math.min(stats[sticker.stat], sticker.goal)
          return (
            <li
              key={sticker.id}
              data-sticker={isEarned ? 'earned' : 'locked'}
              className={`flex flex-col items-center gap-1 rounded-2xl border-3 p-2 text-center ${TILTS[index % TILTS.length]} ${isEarned ? 'border-ink bg-sticker' : 'border-dashed border-ink/30 bg-white'}`}
            >
              <span className={isEarned ? '' : 'opacity-40 grayscale'}>
                <Avatar id={avatar} accessory={sticker.accessory} className="size-14" />
              </span>
              <strong className="leading-tight">{texts.stickers.names[sticker.id]}</strong>
              <span className="text-xs leading-tight">{t.goals[sticker.id](sticker.goal)}</span>
              {isEarned ? (
                <button
                  type="button"
                  disabled={isSaving}
                  aria-pressed={isWorn}
                  onClick={() => wear(isWorn ? null : sticker.accessory)}
                  className="mt-auto min-h-9 w-full cursor-pointer rounded-lg border-2 border-ink bg-paper px-2 text-sm font-bold aria-pressed:bg-ink aria-pressed:text-paper disabled:opacity-60"
                >
                  {isWorn ? t.takeOff : t.wear}
                </button>
              ) : (
                <span className="mt-auto text-xs font-bold tabular-nums opacity-70">{t.progress(have, sticker.goal)}</span>
              )}
              <span className="sr-only">{t.unlocks(t.accessories[sticker.accessory])}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
