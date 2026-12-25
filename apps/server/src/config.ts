import { MAX_PLAYERS } from '@duck/shared'
import { z } from 'zod'

const Env = z.object({
  PORT: z.coerce.number().int().default(3001),
  MIN_PLAYERS: z.coerce.number().int().min(1).max(MAX_PLAYERS).default(4),
  /** Головна адреса сайту. */
  SITE_URL: z.url().default('https://whomovedtheduck.com'),
  /** Render сам кладе сюди свою адресу сервісу (…onrender.com). З неї перенаправляємо на SITE_URL. */
  RENDER_EXTERNAL_HOSTNAME: z.string().optional(),
  /** Render сам кладе сюди коміт, з якого зібрано гру. */
  RENDER_GIT_COMMIT: z.string().optional(),
  /** Рядок підключення до Postgres з паролем бази. Без нього акаунти вимкнено. */
  DATABASE_URL: z.string().min(1).optional(),
  /** Секрет для підпису токенів входу. Щонайменше 32 символи. */
  JWT_SECRET: z.string().min(32).optional(),
  /** Ключ Resend для листів з відгуками. Без нього відгуки лише зберігаються в базі. */
  RESEND_API_KEY: z.string().min(1).optional(),
  /** Пошта, куди приходять відгуки. */
  FEEDBACK_EMAIL: z.email().optional(),
  /** Від кого лист. Без свого домену в Resend - лише onboarding@resend.dev. */
  FEEDBACK_FROM: z.string().min(1).default('Who Moved the Duck <onboarding@resend.dev>'),
})

export const config = Env.parse(process.env)
