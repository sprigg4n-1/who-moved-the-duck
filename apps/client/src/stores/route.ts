import { create } from 'zustand'

const SOLO_PATH = '/solo'

/** Код кімнати з адреси /r/КОД або null, якщо це головна. */
function readCode(): string | null {
  return location.pathname.match(/^\/r\/([^/]+)\/?$/)?.[1].toUpperCase() ?? null
}

const readSolo = () => location.pathname.replace(/\/$/, '') === SOLO_PATH

type Route = {
  code: string | null
  /** Гра самому за адресою /solo. */
  isSolo: boolean
  goHome: () => void
  goToRoom: (code: string) => void
  goSolo: () => void
}

export const useRoute = create<Route>()((set) => {
  const read = () => ({ code: readCode(), isSolo: readSolo() })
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
  }
})
