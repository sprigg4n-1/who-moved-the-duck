import type { AvatarId } from './room.ts'

/** Нікнейм акаунта такий самий завдовжки, як ім'я в грі: ним гравець і грає. */
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

/** Літери будь-якої мови, цифри, _ і -. Без пробілів, щоб «Кіт» і «Кіт » не були різними. */
export const ACCOUNT_NAME_PATTERN = /^[\p{L}\p{N}_-]+$/u

/** Що про акаунт знає сам гравець. Пароля й хеша тут немає. */
export type Account = {
  id: string
  name: string
  avatar: AvatarId | null
  /** Найкращий рахунок у грі самому серед ігор, записаних на сервері. */
  soloBest: number
}

/** token - секрет для повернення після перезавантаження. Клієнт зберігає його в браузері. */
export type Session = { token: string; account: Account }

/**
 * taken - нікнейм зайнятий, wrong - неправильний нікнейм або пароль (не кажемо, що саме),
 * limited - забагато спроб, unavailable - акаунти на сервері вимкнено.
 */
export type AccountError = 'invalid' | 'taken' | 'wrong' | 'limited' | 'unavailable'

export type Credentials = { name: string; password: string }
