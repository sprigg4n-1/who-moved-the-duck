import { type ItemId, MAX_PLACED } from '@duck/shared'
import { create } from 'zustand'

type NotesStore = {
  /** Предмети, які гравець позначив для себе, поки в кімнаті злодій. Їх бачить лише він. */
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
        : [...notes, item].slice(-MAX_PLACED),
    })),
  clear: () => set({ notes: [] }),
}))
