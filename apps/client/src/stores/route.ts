import { create } from 'zustand'

const SOLO_PATH = '/solo'

/** Код кімнати з адреси /r/КОД або null, якщо це головна. */
function readCode(): string | null {
  return location.pathname.match(/^\/r\/([^/]+)\/?$/)?.[1].toUpperCase() ?? null
}

const PRIVACY_PATH = '/privacy'

const readPath = () => location.pathname.replace(/\/$/, '')
const readSolo = () => readPath() === SOLO_PATH
const readPrivacy = () => readPath() === PRIVACY_PATH

type Route = {
  code: string | null
  /** Гра самому за адресою /solo. */
  isSolo: boolean
  /** Сторінка «Приватність». */
  isPrivacy: boolean
  goHome: () => void
  goToRoom: (code: string) => void
  goSolo: () => void
  goPrivacy: () => void
}

export const useRoute = create<Route>()((set) => {
  const read = () => ({ code: readCode(), isSolo: readSolo(), isPrivacy: readPrivacy() })
  const open = (path: string) => {
    history.pushState(null, '', path)
    set(read())
  }
  addEventListener('popstate', () => set(read()))

  return {
    ...read(),
    goHome: () => open('/'),
    goToRoom: (code) => open(`/r/${code}`),
    goSolo: () => open(SOLO_PATH),
    goPrivacy: () => {
      open(PRIVACY_PATH)
      scrollTo(0, 0)
    },
  }
})
