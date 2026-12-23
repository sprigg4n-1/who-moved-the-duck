import { MAX_PLAYERS } from '@duck/shared'
import { z } from 'zod'

const Env = z.object({
  PORT: z.coerce.number().int().default(3001),
  MIN_PLAYERS: z.coerce.number().int().min(1).max(MAX_PLAYERS).default(4),
  /** Render сам кладе сюди коміт, з якого зібрано гру. */
  RENDER_GIT_COMMIT: z.string().optional(),
  /** Рядок підключення до Postgres з паролем бази. Без нього акаунти вимкнено. */
  DATABASE_URL: z.string().min(1).optional(),
  /** Секрет для підпису токенів входу. Щонайменше 32 символи. */
  JWT_SECRET: z.string().min(32).optional(),
})

export const config = Env.parse(process.env)
