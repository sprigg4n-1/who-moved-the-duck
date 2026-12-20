import type { Place, Trick } from '@duck/shared'
import { texts } from '../i18n'

/** Що зробив злодій у темряві, словами. */
export function describeTrick(trick: Trick | null, { cabinet }: Place): string {
  const t = texts.reveal
  if (!trick) return t.untouched
  switch (trick.kind) {
    case 'bluff':
      return t.bluffed
    case 'print':
      return t.framed
    case 'swap':
      return t.swapped(texts.items[trick.items[0]], texts.items[trick.items[1]])
    case 'change': {
      const name = texts.items[trick.item]
      if (!trick.from) return t.added(name)
      if (!trick.to) return t.taken(name)
      const isHidden = trick.to.shelf !== undefined && trick.from.shelf === undefined
      if (!isHidden) return t.moved(name)
      return cabinet.hasDoors ? t.hidden(name) : t.shelved(name)
    }
  }
}
