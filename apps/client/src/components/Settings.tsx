import { useState } from 'react'
import { language, type Language, LANGUAGE_NAMES, switchLanguage, texts } from '../i18n'
import { CAMERA_SPEEDS, LOOKS, MOTIONS, QUALITIES, useSettings } from '../stores/settings'
import { Button } from './Button'
import { Choice } from './Choice'
import { Dialog } from './Dialog'
import { FeedbackForm } from './Feedback'
import { SupportButton } from './Support'
import { VolumeSlider } from './VolumeSlider'

const LANGUAGES: Language[] = ['uk', 'en']

/** Усе, що гравець налаштовує під себе. Діє одразу, кнопки «Зберегти» немає. */
function SettingsDialog({ onClose }: { onClose: () => void }) {
  const t = texts.settings
  const { isMuted, cameraSpeed, quality, motion, look, change } = useSettings()
  const [isFeedback, setIsFeedback] = useState(false)
  if (isFeedback) {
    return (
      <Dialog label={texts.feedback.title} onCancel={onClose}>
        <FeedbackForm onClose={() => setIsFeedback(false)} />
      </Dialog>
    )
  }
  return (
    <Dialog label={t.title} onCancel={onClose}>
      <h2 tabIndex={-1} className="mb-2 text-2xl font-bold outline-none short:mb-1 short:text-xl">
        {t.title}
      </h2>
      <div className="flex flex-col gap-3 short:grid short:grid-cols-2 short:gap-x-4 short:gap-y-2">
        <div>
          <p className="font-bold">{t.sound}</p>
          <VolumeSlider />
          <label className="flex min-h-11 cursor-pointer items-center gap-2 short:min-h-8">
            <input
              type="checkbox"
              checked={isMuted}
              onChange={(event) => change({ isMuted: event.target.checked })}
              className="size-5 cursor-pointer accent-thread"
            />
            {t.mute}
          </label>
        </div>
        <Choice
          label={t.look}
          options={LOOKS}
          value={look}
          format={(option) => t.looks[option]}
          onChange={(option) => change({ look: option })}
        />
        <Choice
          label={t.language}
          options={LANGUAGES}
          value={language}
          format={(option) => LANGUAGE_NAMES[option].full}
          onChange={switchLanguage}
        />
        <Choice
          label={t.camera}
          options={CAMERA_SPEEDS}
          value={cameraSpeed}
          format={(option) => t.cameraSpeeds[option]}
          onChange={(option) => change({ cameraSpeed: option })}
        />
        <Choice
          label={t.quality}
          options={QUALITIES}
          value={quality}
          format={(option) => t.qualities[option]}
          onChange={(option) => change({ quality: option })}
        />
        <Choice
          label={t.motion}
          options={MOTIONS}
          value={motion}
          format={(option) => t.motions[option]}
          onChange={(option) => change({ motion: option })}
        />
        <div className="mt-2 flex flex-col gap-2 short:mt-auto">
          <SupportButton look="button" />
          <Button look="plain" onClick={() => setIsFeedback(true)}>
            {texts.feedback.open}
          </Button>
          <Button onClick={onClose}>{t.done}</Button>
        </div>
      </div>
    </Dialog>
  )
}

type Props = {
  /** Писати слово, а не лише шестерню. */
  isFull?: boolean
  className?: string
}

/** Кнопка з шестернею разом із вікном налаштувань. */
export function SettingsButton({ isFull = false, className = '' }: Props) {
  const t = texts.settings
  const [isOpen, setIsOpen] = useState(false)
  return (
    <>
      <Button
        look="plain"
        aria-label={isFull ? undefined : t.title}
        title={t.title}
        onClick={() => setIsOpen(true)}
        className={`${isFull ? 'px-3!' : 'px-2.5!'} ${className}`}
      >
        <span className="flex items-center justify-center gap-2">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2">
            <circle cx="12" cy="12" r="3" />
            <path
              strokeLinejoin="round"
              transform="translate(0 1)"
              d="M10.3 3h3.4l.5 2.4 1.7.9 2.3-.9 1.7 2.9-1.8 1.6v2.2l1.8 1.6-1.7 2.9-2.3-.9-1.7.9-.5 2.4h-3.4l-.5-2.4-1.7-.9-2.3.9-1.7-2.9 1.8-1.6v-2.2L3.9 8.3l1.7-2.9 2.3.9 1.7-.9z"
            />
          </svg>
          {isFull && t.title}
        </span>
      </Button>
      {isOpen && <SettingsDialog onClose={() => setIsOpen(false)} />}
    </>
  )
}
