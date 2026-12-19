import type { Check, ItemId } from '@duck/shared'
import { texts } from '../i18n'

/** Що відповіла картка детектива, по рядку на предмет. */
export function describeCheck(check: Check): string[] {
  const t = texts.detective
  const name = (item: ItemId) => texts.items[item]
  if (check.kind === 'item') return [check.wasTouched ? t.touched(name(check.item)) : t.untouched(name(check.item))]
  return check.items.map(({ item, wasInRoom }) => (wasInRoom ? t.inRoom(name(item)) : t.notInRoom(name(item))))
}
