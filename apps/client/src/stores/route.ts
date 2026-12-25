import { create } from 'zustand'

const SOLO_PATH = '/solo'
const PRIVACY_PATH = '/privacy'

/** Код кімнати з адреси /r/КОД або null, якщо це головна. */
function readCode(): string | null {
  return location.pathname.match(/^\/r\/([^/]+)\/?$/)?.[1].toUpperCase() ?? null
}

const readPath = () => location.pathname.replace(/\/$/, '')
const read = () => ({ code: readCode(), isSolo: readPath() === SOLO_PATH, isPrivacy: readPath() === PRIVACY_PATH })

/** Гра - кімната з друзями або гра самому. */
const isGame = ({ code, isSolo }: { code: string | null; isSolo: boolean }) => code !== null || isSolo

type Route = {
  code: string | null
  /** Гра самому за адресою /solo. */
  isSolo: boolean
  /** Сторінка «Приватність». */
  isPrivacy: boolean
  /** Гравець натиснув «Назад» посеред гри: меню питає, чи справді вийти. */
  isLeaveAsked: boolean
  goHome: () => void
  goToRoom: (code: string) => void
  goSolo: () => void
  goPrivacy: () => void
  /** Меню гри показало питання про вихід. */
  answerLeave: () => void
  /** Поки йде гра з меню, «Назад» не виводить одразу, а питає. Повертає, як прибрати. */
  guardLeave: () => () => void
}

/**
 * Адреса в рядку браузера. Правила для «Назад» і «Вперед»:
 * - вийшов з гри кнопкою - запис гри в історії замінюється головною, тож повернутися в неї «Назад» не вийде;
 * - «Назад» посеред гри не виводить одразу: гра лишається, а меню питає, чи вийти;
 * - у гру не можна потрапити кроком по історії: така адреса веде на головну.
 *   Посилання на кімнату й оновлення сторінки працюють, як і раніше.
 */
export const useRoute = create<Route>()((set, get) => {
  let guards = 0
  let path = location.pathname

  const show = () => {
    path = location.pathname
    set(read())
  }

  const open = (next: string) => {
    history.pushState(null, '', next)
    show()
  }

  addEventListener('popstate', () => {
    const before = get()
    if (isGame(before) && guards > 0) {
      // Гра ще йде: повертаємо її адресу й питаємо. Вийти можна з меню.
      history.pushState(null, '', path)
      set({ isLeaveAsked: true })
      return
    }
    if (isGame(read())) history.replaceState(null, '', '/')
    show()
  })

  return {
    ...read(),
    isLeaveAsked: false,
    goHome: () => {
      // З гри йдемо заміною запису: «Назад» уже не поверне в неї.
      if (isGame(get())) {
        history.replaceState(null, '', '/')
        show()
      } else open('/')
    },
    goToRoom: (code) => open(`/r/${code}`),
    goSolo: () => open(SOLO_PATH),
    goPrivacy: () => {
      open(PRIVACY_PATH)
      scrollTo(0, 0)
    },
    answerLeave: () => set({ isLeaveAsked: false }),
    guardLeave: () => {
      guards++
      return () => {
        guards--
      }
    },
  }
})
