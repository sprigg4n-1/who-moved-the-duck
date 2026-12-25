import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import { registerAccounts } from './accounts/handlers.ts'
import { createPostgresStore } from './accounts/postgresStore.ts'
import type { HistoryStore } from './accounts/history.ts'
import type { AccountStore } from './accounts/store.ts'
import { createTokens } from './accounts/tokens.ts'
import { config } from './config.ts'
import { type FeedbackStore, registerFeedback } from './feedback/handlers.ts'
import { createMailer } from './feedback/mail.ts'
import { formatReport } from './game/report.ts'
import { type GameServer, registerRooms } from './rooms/handlers.ts'
import { formatSoloReport } from './solo/SoloRunner.ts'
import { createSite } from './site.ts'

const SEAT_HOLD_MS = 60_000
/** Найбільше повідомлення від клієнта, у байтах. Нашим вистачає з великим запасом. */
const MAX_MESSAGE = 10_000

const CLIENT = fileURLToPath(new URL('../../client/dist', import.meta.url))

const http = createServer(
  createSite(CLIENT, {
    siteUrl: config.SITE_URL,
    oldHosts: config.RENDER_EXTERNAL_HOSTNAME ? [config.RENDER_EXTERNAL_HOSTNAME] : [],
  }),
)
const io: GameServer = new Server(http, { maxHttpBufferSize: MAX_MESSAGE })

/**
 * Без бази гра працює, лише без акаунтів. Пишемо тільки код помилки: текст може містити
 * частину рядка підключення, а в ньому пароль.
 */
const errorCode = (error: unknown) => {
  const { code, name } = error as { code?: string; name?: string }
  return code ?? name ?? 'unknown'
}

async function connectAccounts(): Promise<(AccountStore & HistoryStore & FeedbackStore) | null> {
  if (!config.DATABASE_URL || !config.JWT_SECRET) {
    console.log('Акаунти вимкнено: немає DATABASE_URL або JWT_SECRET')
    return null
  }
  try {
    const store = await createPostgresStore(config.DATABASE_URL)
    console.log('Акаунти увімкнено')
    return store
  } catch (error) {
    console.error('Акаунти вимкнено: не вдалося підключитися до бази, код', errorCode(error))
    return null
  }
}

const store = await connectAccounts()

registerRooms(io, {
  history: store,
  onHistoryError: (error) => console.error('Не вдалося записати гру в історію, код', errorCode(error)),
  minPlayers: config.MIN_PLAYERS,
  seatHoldMs: SEAT_HOLD_MS,
  version: config.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'local',
  onGameEnd: (report) => console.log(formatReport(report)),
  onSoloEnd: (report) => console.log(formatSoloReport(report)),
  timing: {
    roleMs: 6_000,
    secondMs: 1_000,
    darkMs: 60_000,
    againMs: 7_000,
    voteMs: 45_000,
    lastVoteMs: 5_000,
    breakMs: 8_000,
    holdMs: 5_000,
  },
})

registerAccounts(io, {
  store,
  history: store,
  tokens: config.JWT_SECRET ? createTokens(config.JWT_SECRET) : null,
  onError: (error) => console.error('Помилка бази акаунтів, код', errorCode(error)),
})

const { RESEND_API_KEY, FEEDBACK_EMAIL, FEEDBACK_FROM } = config
if (!RESEND_API_KEY || !FEEDBACK_EMAIL) console.log('Листи з відгуками вимкнено: немає RESEND_API_KEY або FEEDBACK_EMAIL')
registerFeedback(io, {
  store,
  notify: RESEND_API_KEY && FEEDBACK_EMAIL ? createMailer({ apiKey: RESEND_API_KEY, to: FEEDBACK_EMAIL, from: FEEDBACK_FROM }) : null,
  version: config.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'local',
  onError: (error) => console.error('Не вдалося зберегти чи надіслати відгук, код', errorCode(error)),
})

http.listen(config.PORT, () => {
  console.log(`Сервер гри: порт ${config.PORT}, гравців щонайменше ${config.MIN_PLAYERS}`)
})
