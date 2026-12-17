import type { ItemId } from '@duck/shared'
import { create } from 'zustand'

export const MAX_NOTES = 2

type NotesStore = {
  /** Предмети, які гравець позначив для себе під час погляду. Їх бачить лише він. */
  notes: ItemId[]
  /** Позначає або знімає позначку. Зайва витісняє найстарішу. */
  toggle: (item: ItemId) => void
  clear: () => void
}

export const useNotes = create<NotesStore>()((set) => ({
  notes: [],
  toggle: (item) =>
    set(({ notes }) => ({
      notes: notes.includes(item)
        ? notes.filter((note) => note !== item)
        : [...notes, item].slice(-MAX_NOTES),
    })),
  clear: () => set({ notes: [] }),
}))
