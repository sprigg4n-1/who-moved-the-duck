/** Відгук з гри: баг, ідея чи інше. Приходить розробникові на пошту. */
export const FEEDBACK_KINDS = ['bug', 'idea', 'other'] as const
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number]

export const FEEDBACK_MIN = 5
export const FEEDBACK_MAX = 1000
/** Пошта чи нік у Telegram, щоб можна було відповісти. Необов'язково. */
export const FEEDBACK_CONTACT_MAX = 100

/**
 * Що було на екрані, коли гравець писав. Лише технічне, щоб знайти баг:
 * без імен, кодів кімнат і чату.
 */
export type FeedbackContext = {
  /** Екран або фаза гри: home, lobby, look, solo… */
  screen: string
  look: string
  language: string
  /** Розмір вікна, наприклад 390x844. */
  viewport: string
}

export type Feedback = {
  kind: FeedbackKind
  text: string
  contact: string
  context: FeedbackContext
}

/** invalid - порожньо чи задовго, limited - забагато за короткий час, unavailable - не вдалося ні зберегти, ні надіслати. */
export type FeedbackError = 'invalid' | 'limited' | 'unavailable'
