/**
 * Куди надсилати донати. Посилання публічні. null - способу ще немає, і гра його не показує.
 * Якщо немає жодного, кнопки «Підтримати гру» теж немає.
 */
export const SUPPORT = {
  /** monobank «Банка»: зручно для України, приймає й іноземні картки. */
  monobank: 'https://send.monobank.ua/jar/5LtZWXZi8f' as string | null,
  /** Ko-fi: картка чи PayPal звідусіль. */
  kofi: 'https://ko-fi.com/romankovinia' as string | null,
}

export type SupportMethod = keyof typeof SUPPORT

/** Способи, що є, у порядку для мови: українською першою «Банка», англійською - Ko-fi. */
export function supportMethods(language: string): SupportMethod[] {
  const order: SupportMethod[] = language === 'uk' ? ['monobank', 'kofi'] : ['kofi', 'monobank']
  return order.filter((method) => SUPPORT[method] !== null)
}
