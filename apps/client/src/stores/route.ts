import { create } from 'zustand'

/** Код кімнати з адреси /r/КОД або null, якщо це головна. */
function readCode(): string | null {
  return location.pathname.match(/^\/r\/([^/]+)\/?$/)?.[1].toUpperCase() ?? null
}

type Route = { code: string | null; goHome: () => void; goToRoom: (code: string) => void }

export const useRoute = create<Route>()((set) => {
  const open = (path: string) => {
    history.pushState(null, '', path)
    set({ code: readCode() })
  }
  addEventListener('popstate', () => set({ code: readCode() }))

  return {
    code: readCode(),
    goHome: () => open('/'),
    goToRoom: (code) => open(`/r/${code}`),
  }
})
