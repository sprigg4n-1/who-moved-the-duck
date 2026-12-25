import type { PlaceId } from './places.ts'
import type { AvatarId } from './room.ts'
import type { Role } from './round.ts'
import type { AccessoryId } from './stickers.ts'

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
  /** Обрана прикраса: її бачать інші в кімнаті. */
  accessory: AccessoryId | null
  /** Прикраси, які відкрили наліпки. */
  accessories: AccessoryId[]
}

/** token - секрет для повернення після перезавантаження. Клієнт зберігає його в браузері. */
export type Session = { token: string; account: Account }

/**
 * rude - грубий нікнейм (його видно в таблиці рекордів),
 * taken - нікнейм зайнятий, wrong - неправильний нікнейм або пароль (не кажемо, що саме),
 * limited - забагато спроб, unavailable - акаунти на сервері вимкнено.
 */
export type AccountError = 'invalid' | 'rude' | 'taken' | 'wrong' | 'limited' | 'unavailable'

export type Credentials = { name: string; password: string }

/** Скільки останніх ігор кожного виду показують «Мої справи». */
export const HISTORY_LIMIT = 20

/** none - гра без переможця. В історію такі не потрапляють, але тип лишаємо чесним. */
export type Outcome = 'win' | 'loss' | 'none'

/** Гра з друзями очима гравця. */
export type HistoryGame = {
  at: string
  role: Role
  outcome: Outcome
  players: number
  rounds: number
  correct: number
  correctToWin: number
  caughtRound: number | null
  places: PlaceId[]
}

export type HistorySolo = { at: string; score: number; levels: number; passed: number }

/** Підсумки за весь час, а не лише за останні ігри зі списку. */
export type PlayerStats = {
  games: number
  wins: number
  thiefGames: number
  thiefWins: number
  /** Свідком або детективом. */
  teamGames: number
  teamWins: number
  /** Скільки разів команда з гравцем викрила злодія. */
  caught: number
  /** Правильно поставлені предмети й раунди за всі ігри: з них - точність. */
  correct: number
  rounds: number
  soloGames: number
  soloBest: number
  soloLevels: number
}

export type History = { stats: PlayerStats; games: HistoryGame[]; solos: HistorySolo[] }

/** Таблиця рекордів гри самому: скільки місць показуємо і за скільки днів рахуємо «тиждень». */
export const LEADERBOARD_SIZE = 10
export const LEADERBOARD_WEEK_DAYS = 7
export const LEADERBOARD_PERIODS = ['week', 'all'] as const
export type LeaderboardPeriod = (typeof LEADERBOARD_PERIODS)[number]

/** Рядок таблиці: лише нік, аватар і найкращий рахунок гравця за період. */
export type LeaderboardEntry = { place: number; name: string; avatar: AvatarId | null; score: number; isMe: boolean }

/** me - місце гравця, якщо він у таблиці, але нижче за перші місця. */
export type Leaderboard = { top: LeaderboardEntry[]; me: LeaderboardEntry | null }
