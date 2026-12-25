import { STICKERS } from '@duck/shared'
import { Avatar } from '../avatars/Avatar'
import { texts } from '../i18n'
import { useAccount } from '../stores/account'

/** Після гри: «Нова наліпка!» з прикрасою, яку можна одразу надіти. Не закриває гру, висить згори. */
export function NewSticker() {
  const account = useAccount((state) => state.account)
  const first = useAccount((state) => state.newStickers[0])
  const dismiss = useAccount((state) => state.dismissSticker)
  const setAccessory = useAccount((state) => state.setAccessory)
  const sticker = STICKERS.find((one) => one.id === first)
  if (!account || !sticker) return null
  const t = texts.stickers

  const wear = async () => {
    await setAccessory(sticker.accessory)
    dismiss()
  }

  return (
    <div role="status" className="fixed inset-x-0 top-3 z-30 flex justify-center px-3">
      <div className="paper flex w-full max-w-sm items-center gap-3 rounded-2xl p-3 text-ink motion-safe:animate-appear">
        <span className="shrink-0 -rotate-6 rounded-xl border-3 border-ink bg-sticker p-1">
          <Avatar id={account.avatar ?? 'owl'} accessory={sticker.accessory} className="size-12" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-hand text-2xl leading-none font-bold text-stamp">{t.earned}</p>
          <p className="font-bold leading-tight">{t.names[sticker.id]}</p>
          <p className="text-sm leading-tight">{t.unlocks(t.accessories[sticker.accessory])}</p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={wear}
              className="min-h-9 flex-1 cursor-pointer rounded-lg border-2 border-ink bg-ink px-2 text-sm font-bold text-paper"
            >
              {t.wear}
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="min-h-9 flex-1 cursor-pointer rounded-lg border-2 border-ink bg-paper px-2 text-sm font-bold"
            >
              {t.later}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
