import { useSettings } from '../stores/settings'

/** Чи прибирати рух: так обрав гравець, а якщо не обирав - як у системі. */
export function prefersLessMotion(): boolean {
  const { motion } = useSettings.getState()
  if (motion !== 'system') return motion === 'less'
  return matchMedia('(prefers-reduced-motion: reduce)').matches
}
