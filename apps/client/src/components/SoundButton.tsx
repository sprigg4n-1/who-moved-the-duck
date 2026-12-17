import { useState } from 'react'
import { texts } from '../i18n'
import { useSound } from '../stores/sound'
import { Button } from './Button'
import { Dialog } from './Dialog'
import { SoundIcon } from './SoundIcon'
import { VolumeSlider } from './VolumeSlider'

/** Кнопка з динаміком: відкриває вікно з гучністю. */
export function SoundButton() {
  const [isOpen, setIsOpen] = useState(false)
  const isSilent = useSound((state) => state.volume === 0)
  const close = () => setIsOpen(false)
  const { volume, close: closeLabel } = texts.sound

  return (
    <>
      <Button
        look="plain"
        aria-label={volume}
        title={volume}
        onClick={() => setIsOpen(true)}
        className="px-2.5!"
      >
        <SoundIcon isSilent={isSilent} />
      </Button>
      {isOpen && (
        <Dialog label={volume} onCancel={close}>
          <h2 className="mb-2 text-2xl font-bold">{volume}</h2>
          <VolumeSlider />
          <Button onClick={close} className="mt-4 w-full">
            {closeLabel}
          </Button>
        </Dialog>
      )}
    </>
  )
}
