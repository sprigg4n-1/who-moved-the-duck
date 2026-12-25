import { type AccessoryId, AVATAR_IDS, type AvatarId, NAME_MAX, NAME_MIN, type Profile } from '@duck/shared'
import { type FormEvent, useState } from 'react'
import { Avatar } from '../avatars/Avatar'
import { texts } from '../i18n'
import { loadProfile } from '../net/memory'
import { useAccount } from '../stores/account'
import type { RoomProblem } from '../stores/room'
import { Button } from './Button'

const NO_AVATARS: AvatarId[] = []

type Props = {
  takenAvatars?: AvatarId[]
  onSubmit: (profile: Profile) => Promise<RoomProblem | null>
  onCancel: () => void
}

export function ProfileForm({ takenAvatars = NO_AVATARS, onSubmit, onCancel }: Props) {
  const account = useAccount((state) => state.account)
  const rememberAvatar = useAccount((state) => state.rememberAvatar)
  const setAccessory = useAccount((state) => state.setAccessory)
  const [saved] = useState(loadProfile)
  // Хто в акаунті, грає під своїм нікнеймом і з останнім аватаром.
  const [name, setName] = useState(account?.name ?? saved?.name ?? '')
  const [wanted, setWanted] = useState(account?.avatar ?? saved?.avatar ?? AVATAR_IDS[0])
  const [accessory, setWorn] = useState<AccessoryId | null>(account?.accessory ?? null)
  const [problem, setProblem] = useState<RoomProblem | null>(null)
  const [isSending, setIsSending] = useState(false)

  const isFree = (id: AvatarId) => !takenAvatars.includes(id)
  const avatar = isFree(wanted) ? wanted : AVATAR_IDS.find(isFree)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!avatar) return
    setIsSending(true)
    // Прикрасу сервер бере з акаунта, тому спершу записуємо її, а тоді сідаємо в кімнату.
    if (account && accessory !== account.accessory) await setAccessory(accessory)
    const found = await onSubmit({ name: name.trim(), avatar })
    if (!found) rememberAvatar(avatar)
    setProblem(found)
    setIsSending(false)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">{texts.profile.title}</h2>

      <label className="flex flex-col gap-1">
        {texts.profile.name}
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          autoFocus
          className="h-12 rounded-xl border-3 border-ink bg-white px-3 text-lg"
        />
      </label>

      <fieldset>
        <legend className="mb-1">{texts.profile.avatar}</legend>
        <div className="grid grid-cols-4 gap-2">
          {AVATAR_IDS.map((id) => (
            <label
              key={id}
              className="flex cursor-pointer flex-col items-center rounded-xl border-2 border-ink/15 bg-white p-1.5 has-checked:border-ink has-checked:bg-sticker has-disabled:cursor-default has-disabled:opacity-40 has-focus-visible:outline-2"
            >
              <input
                type="radio"
                name="avatar"
                checked={avatar === id}
                disabled={!isFree(id)}
                onChange={() => setWanted(id)}
                aria-label={texts.avatars[id]}
                className="sr-only"
              />
              <Avatar id={id} className="size-12" />
              {!isFree(id) && <span className="text-sm">{texts.profile.taken}</span>}
            </label>
          ))}
        </div>
      </fieldset>

      {account && account.accessories.length > 0 && (
        <fieldset>
          <legend className="mb-1">{texts.stickers.pick}</legend>
          <div className="flex flex-wrap gap-2">
            {[null, ...account.accessories].map((id) => (
              <label
                key={id ?? 'none'}
                title={id ? texts.stickers.accessories[id] : texts.stickers.none}
                className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-ink/15 bg-white p-1 has-checked:border-ink has-checked:bg-sticker has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="accessory"
                  checked={accessory === id}
                  onChange={() => setWorn(id)}
                  aria-label={id ? texts.stickers.accessories[id] : texts.stickers.none}
                  className="sr-only"
                />
                {avatar && <Avatar id={avatar} accessory={id} className="size-10" />}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {problem && (
        <p role="alert" className="font-bold text-thread">
          {texts.problems[problem]}
        </p>
      )}

      <div className="flex gap-2">
        <Button look="plain" onClick={onCancel} className="flex-1">
          {texts.profile.cancel}
        </Button>
        <Button
          type="submit"
          disabled={name.trim().length < NAME_MIN || isSending}
          className="flex-1"
        >
          {texts.profile.submit}
        </Button>
      </div>
    </form>
  )
}
