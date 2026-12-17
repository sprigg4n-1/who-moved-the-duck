import { AVATAR_IDS, CODE_ALPHABET, CODE_LENGTH, NAME_MAX, NAME_MIN } from '@duck/shared'
import { z } from 'zod'

// Клієнтові не віримо: усе, що він надсилає, проходить через ці схеми.
export const ProfileSchema = z.object({
  name: z.string().trim().min(NAME_MIN).max(NAME_MAX),
  avatar: z.enum(AVATAR_IDS),
})

const CodeSchema = z
  .string()
  .toUpperCase()
  .regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`))

export const PeekSchema = z.object({ code: CodeSchema })
export const JoinSchema = z.object({ code: CodeSchema, profile: ProfileSchema })
export const ResumeSchema = z.object({ code: CodeSchema, token: z.uuid() })
export const ReadySchema = z.object({ isReady: z.boolean() })
export const KickSchema = z.object({ playerId: z.uuid() })
